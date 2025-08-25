# Smart SPARQL Advisor - Flask Backend
# Refactored for better readability and maintainability

import numpy as np
import requests
import json
import re
import ast
import sys
from typing import List, Dict, Any, Tuple

# Flask imports
from flask import Flask, request, jsonify, Response
from flask_cors import CORS

# Third-party imports
from jsonfinder import jsonfinder
from SPARQLWrapper import SPARQLWrapper, JSON

# Local imports
from q_recom.prompt_gen import Prompt4LLM
from util import extract_python_objects_balanced, make_prompt
from config import (
    QPP_MODEL_API_URL, OLLAMA_URL, DEFAULT_OLLAMA_MODEL,
    AVAILABLE_TEMPLATE_FUNCTIONS, AVAILABLE_MODELS, CORS_HEADERS
)
from qpp_client import QPPModelClient, create_error_response
from ollama_client import OllamaClient
from streaming_utils import StreamingProcessor, create_streaming_data

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Initialize clients
qpp_client = QPPModelClient(api_url = QPP_MODEL_API_URL)
ollama_client = OllamaClient(api_url=OLLAMA_URL)

# Load training queries at startup
print("Loading training queries...")
success, all_queries = qpp_client.get_training_queries()
if not success:
    raise Exception("Failed to fetch training queries at startup")
print(f"Loaded {len(all_queries)} training queries")


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

def extract_streaming_objects(text, current_count):
    """
    Extract JSON objects from streaming text as they become available.
    Returns a list of all objects found so far.
    Handles SPARQL queries with quotes and Python multiline strings.
    """
    try:
        # Use the balanced extraction from util.py
        all_objects = extract_python_objects_balanced(text)
        
        # Additional fallback: try to find JSON arrays
        if not all_objects:
            # Look for JSON array patterns
            array_matches = re.findall(r'\[[\s\S]*?\]', text, re.DOTALL)
            for match in array_matches:
                try:
                    parsed = ast.literal_eval(match)
                    if isinstance(parsed, list):
                        for item in parsed:
                            if isinstance(item, dict) and 'query_text' in item and 'explanation' in item:
                                all_objects.append(item)
                except:
                    continue
        
        print(f"extract_streaming_objects: Found {len(all_objects)} total objects, returning all")
        return all_objects

    except Exception as e:
        print(f"Error in extract_streaming_objects: {e}")
        return []


def extract_list_object(text: str):
    """Extract list object from text, handling fenced code blocks"""
    # If there's a fenced block, grab the first one
    if "```" in text:
        parts = text.split("```")
        # parts[1] is the first fenced block content in typical "prose ```code```" layout
        candidate = parts[1].strip()
    else:
        candidate = text.strip()

    # If the block still has extra prose, slice to the first [...] segment
    if not candidate.startswith("["):
        start = candidate.find("[")
        end = candidate.rfind("]")
        if start == -1 or end == -1 or end < start:
            raise ValueError("No top-level list found.")
        candidate = candidate[start:end+1]

    # Parse as a safe Python literal (handles """...""" just fine)
    return ast.literal_eval(candidate)


def build_llm_prompt(query, top_queries):
    """
    Placeholder function to build a prompt for the LLM using the input query and top alternative queries.
    """
    prompt = f"Given the following SPARQL query:\n{query}\n\nHere are the top similar queries:\n"
    for i, tq in enumerate(top_queries, 1):
        prompt += f"{i}. {tq}\n"
    prompt += "\nPlease provide a helpful suggestion or analysis."
    return prompt


# ============================================================================
# QPP MODEL PROXY ENDPOINTS
# ============================================================================

@app.route('/api/runtime_prediction', methods=['POST'])
def runtime_prediction():
    """Proxy endpoint for QPP model runtime prediction"""
    try:
        response = requests.post(f"{QPP_MODEL_API_URL}/api/runtime_prediction", json=request.json)
        return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify(create_error_response("QPP model connection failed", str(e))[0]), 500


@app.route('/api/embeddings', methods=['POST'])
def embeddings():
    """Proxy endpoint for QPP model embeddings"""
    try:
        response = requests.post(f"{QPP_MODEL_API_URL}/api/embeddings", json=request.json)
        return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify(create_error_response("QPP model connection failed", str(e))[0]), 500


# ============================================================================
# ALTERNATIVE QUERIES ENDPOINTS
# ============================================================================

@app.route('/api/alternative_queries', methods=['POST'])
def alternative_queries():
    """Generate alternative SPARQL queries with streaming support"""
    # Parse request data
    data = request.json
    query = data.get('query')
    llm = data.get('LLM', None)
    top_n = data.get('top_n', 3)
    X = data.get('X', 3)  # Number of queries to generate
    template_function = data.get('template_function', "build_sparql_optimization_prompt01")
    
    print(f"Received query: {query}, LLM: {llm}, Top N: {top_n}, X: {X}, Template: {template_function}")
    
    # LLM options for generation
    options = {
        "temperature": 0.15,
        "top_p": 0.9,
        "repeat_penalty": 1.1,
        "num_ctx": 8192,
        "num_predict": -1,
        "num_thread": 16,
        "gpu_layers": 999,
        "stop": []
    }
    
    # Get similar queries from QPP model
    success, top_queries, top_indices = qpp_client.get_top_similar_queries(query, top_n)
    if not success:
        return jsonify(create_error_response("Failed to get similar queries")[0]), 500
    
    # Generate prompt using template
    prompt = make_prompt(query, top_queries, n=X, template_function=template_function)
    print(f"Generated prompt for {X} queries using template {template_function}, prompt length: {len(prompt)}")
    
    def generate_streaming_response():
        # Initialize streaming processor
        processor = StreamingProcessor(qpp_client)
        try:
            # Send initial data
            yield create_streaming_data("initial", top_queries=top_queries, prompt=prompt)
            # Create system message
            system_msg = f"You must generate exactly {X} different SPARQL query alternatives. Output ONLY a valid Python list of dictionaries, where each dictionary has 'query_text' and 'explanation' keys. Do not include any other text or explanations outside the list."
            # Create payload for LLM
            payload = ollama_client.create_payload(
                prompt=prompt,
                model=llm or DEFAULT_OLLAMA_MODEL,
                system=system_msg,
                options=options,
                stream=True
            )
            # Process streaming response
            for chunk in ollama_client.send_streaming_request(payload):
                if chunk["type"] == "error":
                    yield create_streaming_data("error", error=chunk["error"])
                    return
                if chunk["type"] == "chunk":
                    # Process chunk and get any new objects
                    new_objects = processor.process_chunk(chunk["text"])
                    # Send new objects as they're found
                    for obj in new_objects:
                        yield create_streaming_data("query_object", object=obj)
                        print(f"Sent object {len(processor.current_objects)}: {obj.get('explanation', 'No explanation')[:50]}... (prediction: {obj.get('runtime_prediction', 'N/A')})")
                    # Check if we're done
                    if chunk["done"] or len(processor.current_objects) >= X:
                        # Try final extraction
                        final_objects = processor.finalize(X)
                        for obj in final_objects:
                            yield create_streaming_data("query_object", object=obj)
                            print(f"Final object {len(processor.current_objects)}: {obj.get('explanation', 'No explanation')[:50]}... (prediction: {obj.get('runtime_prediction', 'N/A')})")
                        # Send completion
                        yield create_streaming_data("complete", total_objects=len(processor.current_objects))
                        print(f"Streaming completed with {len(processor.current_objects)} objects (requested: {X})")
                        return
        except GeneratorExit:
            print("Client disconnected: streaming generator exiting early.")
            return
        except Exception as e:
            print(f"Exception in streaming generator: {e}")
            #yield create_streaming_data("error", error=str(e))
            return
    
    return Response(
        generate_streaming_response(),
        mimetype='text/plain',
        headers=CORS_HEADERS
    )


@app.route('/api/alternative_queries_prompt', methods=['POST'])
def alternative_queries_prompt():
    """Get alternative queries and generated prompt (non-streaming)"""
    data = request.json
    query = data.get('query')
    include_training = data.get('include_training', False)
    template_function = data.get('template_function', None)
    n = data.get('n', 3)
    
    # Get similar queries from QPP model
    success, top_queries, top_indices = qpp_client.get_top_similar_queries(query, 3)
    if not success:
        return jsonify(create_error_response("Failed to get similar queries")[0]), 500
    
    # Generate prompt
    prompt = make_prompt(query, top_queries, n=n, template_function=template_function)
    result = {
        'alternatives': top_queries, 
        'prompt': prompt, 
        'template_function': template_function
    }
    
    if include_training:
        result['training_queries'] = top_indices
    
    return jsonify(result)


# ============================================================================
# LLM PROMPT ENDPOINTS
# ============================================================================

@app.route('/api/llm_prompt', methods=['POST'])
def llm_prompt():
    """Send direct prompt to LLM with optional streaming"""
    data = request.json
    prompt = data.get('prompt')
    model = data.get('model', DEFAULT_OLLAMA_MODEL)
    system = data.get('system', "Output ONLY a JSON list of object with 'query_text' being a valid SPARQL 1.1 query and 'explanation' being a human-readable explanation of the query. No explanations.")
    options = data.get('options', {
        "temperature": 0.15,
        "top_p": 0.9,
        "repeat_penalty": 1.07,
        "num_ctx": 8192,
        "num_predict": 512,
        "num_thread": 8,
        "gpu_layers": 999
    })
    stream = data.get('stream', False)
    
    if not prompt:
        return jsonify(create_error_response("No prompt provided")[0]), 400
    
    # Create payload for Ollama
    payload = ollama_client.create_payload(
        prompt=prompt,
        model=model,
        system=system,
        options=options,
        stream=stream
    )
    
    if stream:
        # Return streaming response
        def generate_streaming_response():
            for chunk in ollama_client.send_streaming_request(payload):
                yield f"data: {json.dumps(chunk)}\n\n"
        
        return Response(
            generate_streaming_response(),
            mimetype='text/plain',
            headers=CORS_HEADERS
        )
    else:
        # Non-streaming response
        result = ollama_client.send_request(payload)
        if result["success"]:
            return jsonify({'result': result["result"]})
        else:
            return jsonify(create_error_response("Ollama request failed", result["error"])[0]), 500


@app.route('/api/conditional_query', methods=['POST'])
def conditional_query():
    """Conditional query processing based on runtime prediction"""
    data = request.json
    query = data.get('query')
    llm = data.get('LLM', None)
    
    # Get runtime prediction
    success, prediction = qpp_client.get_runtime_prediction(query)
    if not success:
        return jsonify(create_error_response("Failed to get runtime prediction")[0]), 500
    
    if prediction == 2:  # Slow query
        # Get alternatives and generate LLM response
        success, top_queries, _ = qpp_client.get_top_similar_queries(query, 3)
        if not success:
            return jsonify(create_error_response("Failed to get similar queries")[0]), 500
        
        # Generate prompt and get LLM response
        prompter = Prompt4LLM(None)
        prompt = prompter.generate(query, 3, sim_queries=top_queries)
        payload = ollama_client.create_payload(prompt=prompt, model=llm, stream=False)
        
        result = ollama_client.send_request(payload)
        llm_response = result["result"] if result["success"] else f"Ollama request failed: {result['error']}"
        
        return jsonify({
            'alternatives': top_queries,
            'llm_response': llm_response,
            'runtime_interval': prediction
        })
    else:  # Fast query
        return jsonify({'runtime_interval': prediction})


# ============================================================================
# UTILITY AND CONFIGURATION ENDPOINTS
# ============================================================================

@app.route('/api/proxy_sparql', methods=['POST'])
def proxy_sparql():
    """Proxy endpoint for SPARQL queries"""
    data = request.json
    endpoint = data.get('endpoint')
    query = data.get('query')
    
    if not endpoint or not query:
        return jsonify(create_error_response("Missing endpoint or query")[0]), 400
    
    try:
        sparql = SPARQLWrapper(endpoint)
        sparql.setQuery(query)
        sparql.setReturnFormat(JSON)
        results = sparql.query().convert()
        return jsonify(results)
    except Exception as e:
        return jsonify(create_error_response("SPARQL query failed", str(e))[0]), 500


@app.route('/api/available_template_functions', methods=['GET'])
def available_template_functions():
    """Return a list of available template functions"""
    return jsonify({"template_functions": AVAILABLE_TEMPLATE_FUNCTIONS})


@app.route('/api/available_llms', methods=['GET'])
def available_llms():
    """Return a list of available LLM models"""
    return jsonify({"models": AVAILABLE_MODELS})


# ============================================================================
# TRAINING QUERIES AND FILTERING ENDPOINTS
# ============================================================================

# Add filtering utility imports
sys.path.append("../utils")
try:
    from utils.filtering import filter_training_queries
except ImportError:
    def filter_training_queries(input_query, training_queries):
        """Fallback filter function if utils module not available"""
        return training_queries


def exec_user_filter_function(function_code, input_query, training_queries):
    """
    WARNING: This executes arbitrary Python code and is NOT safe for production use.
    Only use in trusted, research, or local environments.
    """
    local_vars = {}
    try:
        exec(function_code, {}, local_vars)
        user_func = local_vars.get('filter_training_queries')
        if user_func is None:
            return []
        return user_func(input_query, training_queries)
    except Exception as e:
        return []


@app.route('/api/training_queries', methods=['GET', 'POST'])
def training_queries():
    """Get training queries (all or filtered)"""
    try:
        if request.method == 'POST':
            input_query = request.json.get('query', '')
            success, all_queries_data = qpp_client.get_training_queries()
            if not success:
                return jsonify(create_error_response("Failed to get training queries")[0]), 500
            
            filtered = filter_training_queries(input_query, all_queries_data)
            return jsonify({'training_queries': filtered})
        else:
            # GET request - proxy to QPP model
            response = requests.get(f"{QPP_MODEL_API_URL}/api/training_queries")
            return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify(create_error_response("Training queries request failed", str(e))[0]), 500


@app.route('/api/representative_training_queries', methods=['POST', 'OPTIONS'])
def representative_training_queries():
    """Get top-N most similar training queries using dot product similarity"""
    # Handle CORS preflight
    if request.method == 'OPTIONS':
        return ('', 204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        })
    
    try:
        data = request.json
        input_query = data.get('input_query', '')
        training_queries = data.get('training_queries', [])
        num_representative = int(data.get('num_representative', 3))
        
        # Get all training queries and embeddings from QPP model
        success, all_qpp_queries = qpp_client.get_training_queries()
        if not success:
            return jsonify(create_error_response("Failed to get training queries")[0]), 500
        
        # Build lookup dictionaries
        id2embedding = {q['id']: np.array(q['embedding']) for q in all_qpp_queries if 'embedding' in q}
        id2text = {q['id']: q['query'] for q in all_qpp_queries}
        
        # Filter to only requested training queries
        filtered_ids = [q['id'] for q in training_queries]
        filtered_id2embedding = {k: v for k, v in id2embedding.items() if k in filtered_ids}
        
        # Get embedding for input query
        success, input_embedding = qpp_client.get_embeddings(input_query)
        if not success:
            return jsonify(create_error_response("Failed to get embeddings")[0]), 500
        
        input_embedding = np.array(input_embedding)
        
        # Use similarity function from q_recom module
        from q_recom.latent_repres import top_x_similar_queries_dot
        top_ids = top_x_similar_queries_dot(filtered_id2embedding, input_embedding, num_representative)
        
        representatives = [{"id": tid, "query": id2text[tid]} for tid in top_ids if tid in id2text]
        return jsonify({"representative_queries": representatives})
        
    except Exception as e:
        return jsonify(create_error_response("Representative queries request failed", str(e))[0]), 500


# ============================================================================
# APPLICATION STARTUP
# ============================================================================

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
