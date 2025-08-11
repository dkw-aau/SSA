import numpy as np




from q_recom.prompt_gen import Prompt4LLM
from flask import Flask, request, jsonify
from flask_cors import CORS

import requests
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from jsonfinder import jsonfinder
from SPARQLWrapper import SPARQLWrapper, JSON

app = Flask(__name__)
CORS(app)

QPP_MODEL_API_URL = "http://localhost:5001"
OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama2"
#OLLAMA_MODEL = "phi3:mini"
OLLAMA_MODEL = "qwen3:8b"
#OLLAMA_MODEL ="gpt-oss:20b"




response = requests.get(f"{QPP_MODEL_API_URL}/api/training_queries")
if response.status_code != 200:
    raise Exception(f"Failed to fetch training queries: {response.text}")
all_queries = response.json().get('training_queries', [])



# Proxy endpoint for QPP model runtime prediction
@app.route('/api/runtime_prediction', methods=['POST'])
def runtime_prediction():
    try:
        response = requests.post(f"{QPP_MODEL_API_URL}/api/runtime_prediction", json=request.json)
        return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Proxy endpoint for QPP model embeddings
@app.route('/api/embeddings', methods=['POST'])
def embeddings():
    try:
        response = requests.post(f"{QPP_MODEL_API_URL}/api/embeddings", json=request.json)
        return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def build_llm_prompt(query, top_queries):
    """
    Placeholder function to build a prompt for the LLM using the input query and top alternative queries.
    """
    prompt = f"Given the following SPARQL query:\n{query}\n\nHere are the top similar queries:\n"
    for i, tq in enumerate(top_queries, 1):
        prompt += f"{i}. {tq}\n"
    prompt += "\nPlease provide a helpful suggestion or analysis."
    return prompt


@app.route('/api/alternative_queries', methods=['POST'])
def alternative_queries():
    data = request.json
    query = data.get('query')
    llm = data.get('LLM', None)
    # Get top similar queries from QPP model app
    try:
        qpp_resp = requests.post(f"{QPP_MODEL_API_URL}/api/top_similar_queries", json={"query": query, "top_n": 3})
        if qpp_resp.status_code != 200:
            return jsonify({'error': 'QPP model error', 'details': qpp_resp.text}), 500
        qpp_data = qpp_resp.json()
        top_queries = qpp_data.get('queries', [])
    except Exception as e:
        return jsonify({'error': f'QPP model connection failed: {str(e)}'}), 500
    # Build prompt for LLM
    prompter = Prompt4LLM(None)
    prompt = prompter.generate(query, 10, sim_queries=top_queries)
    payload = {
        "model": llm if llm else OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False
    }
    try:
        response = requests.post(OLLAMA_URL, json=payload)
        if response.status_code == 200:
            llm_response = response.json().get("response", "")
            json_res = [x for x in jsonfinder(llm_response)]
            json_obj = None
            for obj2 in json_res:
                start, end, obj = obj2
                if obj is None:
                    continue
                if isinstance(obj, list):
                    if isinstance(obj[0], dict) and 'query_text' in obj[0].keys() and 'explanation' in obj[0].keys():
                        json_obj = obj
                        break
                    break
        else:
            llm_response = f"Ollama request failed: {response.text}"
            json_res = []
    except Exception as e:
        llm_response = str(e)
        json_res = ["exception", llm_response]

    if json_obj is None:
        return jsonify([json_res, json_obj])
    return jsonify(json_obj)


@app.route('/api/alternative_queries_prompt', methods=['POST'])
def alternative_queries_prompt():
    data = request.json
    query = data.get('query')
    include_training = data.get('include_training', False)
    # Get top similar queries from QPP model app
    try:
        qpp_resp = requests.post(f"{QPP_MODEL_API_URL}/api/top_similar_queries", json={"query": query, "top_n": 3})
        if qpp_resp.status_code != 200:
            return jsonify({'error': 'QPP model error', 'details': qpp_resp.text}), 500
        qpp_data = qpp_resp.json()
        top_queries = qpp_data.get('queries', [])
        top_indices = qpp_data.get('indices', [])
    except Exception as e:
        return jsonify({'error': f'QPP model connection failed: {str(e)}'}), 500
    prompter = Prompt4LLM(None)
    prompt = prompter.generate(query, 3, sim_queries=top_queries)
    result = {'alternatives': top_queries, 'prompt': prompt}
    if include_training:
        result['training_queries'] = top_indices
    return jsonify(result)

@app.route('/api/llm_prompt', methods=['POST'])
def llm_prompt():
    data = request.json
    prompt = data.get('prompt')
    model = data.get('model', OLLAMA_MODEL)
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
    if not prompt:
        return jsonify({'error': 'No prompt provided'}), 400
    payload = {
        "model": model,
        "prompt": prompt,
        "system": system,
        "options": options,
        "stream": False
    }
    try:
        response = requests.post(OLLAMA_URL, json=payload)
        if response.status_code == 200:
            result = response.json().get("response", "")
            return jsonify({'result': result})
        else:
            return jsonify({'error': 'Ollama request failed', 'details': response.text}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/conditional_query', methods=['POST'])
def conditional_query():
    data = request.json
    query = data.get('query')
    llm = data.get('LLM', None)
    # 1. Predict runtime interval using QPP model app
    try:
        pred_resp = requests.post(f"{QPP_MODEL_API_URL}/api/runtime_prediction", json={"query": query})
        if pred_resp.status_code != 200:
            return jsonify({'error': 'QPP model error', 'details': pred_resp.text}), 500
        pred_data = pred_resp.json()
        pred = pred_data.get('prediction')
        interval = int(pred) if hasattr(pred, '__int__') else int(pred[0])
    except Exception as e:
        return jsonify({'error': f'QPP model connection failed: {str(e)}'}), 500

    if interval == 2:
        # Slow: return alternatives and prediction
        try:
            qpp_resp = requests.post(f"{QPP_MODEL_API_URL}/api/top_similar_queries", json={"query": query, "top_n": 3})
            if qpp_resp.status_code != 200:
                return jsonify({'error': 'QPP model error', 'details': qpp_resp.text}), 500
            qpp_data = qpp_resp.json()
            top_queries = qpp_data.get('queries', [])
        except Exception as e:
            return jsonify({'error': f'QPP model connection failed: {str(e)}'}), 500
        prompter = Prompt4LLM(None)
        prompt = prompter.generate(query, 3, sim_queries=top_queries)
        payload = {"model": OLLAMA_MODEL, "prompt": prompt, "stream": False}
        try:
            response = requests.post(OLLAMA_URL, json=payload)
            if response.status_code == 200:
                llm_response = response.json().get("response", "")
            else:
                llm_response = f"Ollama request failed: {response.text}"
        except Exception as e:
            llm_response = str(e)
        return jsonify({
            'alternatives': top_queries,
            'llm_response': llm_response,
            'runtime_interval': interval
        })
    else:
        # Fast: just return the prediction
        return jsonify({'runtime_interval': interval})

@app.route('/api/proxy_sparql', methods=['POST'])
def proxy_sparql():
    data = request.json
    endpoint = data.get('endpoint')
    query = data.get('query')
    if not endpoint or not query:
        return jsonify({'error': 'Missing endpoint or query'}), 400
    try:
        sparql = SPARQLWrapper(endpoint)
        sparql.setQuery(query)
        sparql.setReturnFormat(JSON)
        results = sparql.query().convert()
        return jsonify(results)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/available_llms', methods=['GET'])
def available_llms():
    # Example: static list, or you could fetch from Ollama API if needed
    models = [
        "llama2",
        "phi3:mini",
        "qwen3:8b",
        "gpt-oss:20b",
        "smollm2:360m"
    ]
    return jsonify({"models": models})



# Filtering utility import
import sys
sys.path.append("../utils")
try:
    from utils.filtering import filter_training_queries
except ImportError:
    def filter_training_queries(input_query, training_queries):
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

# Proxy endpoint for QPP model training queries and embeddings (GET: all, POST: filtered)
@app.route('/api/training_queries', methods=['GET', 'POST'])
def training_queries():
    try:
        if request.method == 'POST':
            input_query = request.json.get('query', '')
            function_code = request.json.get('function_code', None)
            response = requests.get(f"{QPP_MODEL_API_URL}/api/training_queries")
            if response.status_code != 200:
                return (response.text, response.status_code, response.headers.items())
            all_queries = response.json().get('training_queries', [])
            if function_code:
                filtered = exec_user_filter_function(function_code, input_query, all_queries)
            else:
                filtered = filter_training_queries(input_query, all_queries)
            return jsonify({'training_queries': filtered})
        else:
            response = requests.get(f"{QPP_MODEL_API_URL}/api/training_queries")
            return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Endpoint to get top-N most similar training queries using top_x_similar_queries_dot
@app.route('/api/representative_training_queries', methods=['POST', 'OPTIONS'])
def representative_training_queries():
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
        # Get embeddings for all training queries
        # Fetch embeddings from QPP model API for each training query
        # (Assume each training_query is a dict with 'id' and 'query')
        # For efficiency, fetch all embeddings in one call if possible, else one by one
        # Here, we fetch all embeddings from the QPP model API
        qpp_resp = requests.get(f"{QPP_MODEL_API_URL}/api/training_queries")
        if qpp_resp.status_code != 200:
            return jsonify({'error': 'QPP model error', 'details': qpp_resp.text}), 500
        all_qpp_queries = qpp_resp.json().get('training_queries', [])
        # Build id->embedding dict for all available training queries
        id2embedding = {q['id']: np.array(q['embedding']) for q in all_qpp_queries if 'embedding' in q}
        # Build id->query text dict for all available training queries
        id2text = {q['id']: q['query'] for q in all_qpp_queries}
        # Filter to only those in the provided training_queries
        filtered_ids = [q['id'] for q in training_queries]
        filtered_id2embedding = {k: v for k, v in id2embedding.items() if k in filtered_ids}
        # Get embedding for input_query
        emb_resp = requests.post(f"{QPP_MODEL_API_URL}/api/embeddings", json={"query": input_query})
        if emb_resp.status_code != 200:
            return jsonify({'error': 'QPP model error', 'details': emb_resp.text}), 500
        input_embedding = np.array(emb_resp.json().get('embeddings'))
        # Use top_x_similar_queries_dot
        from q_recom.latent_repres import top_x_similar_queries_dot
        top_ids = top_x_similar_queries_dot(filtered_id2embedding, input_embedding, num_representative)
        representatives = [{"id": tid, "query": id2text[tid]} for tid in top_ids if tid in id2text]
        return jsonify({"representative_queries": representatives})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    #app.run(host='0.0.0.0', port=5000, debug=True)
    app.run(host='0.0.0.0', port=5000)



