from q_recom.prompt_gen import Prompt4LLM
from flask import Flask, request, jsonify
from flask_cors import CORS
from q_recom.latent_repres import get_id_to_text, get_model, get_latent_rep, get_pred_from_lat, get_training_query_reps, top_x_similar_queries_dot
import requests
import pickle, os
import json
from jsonfinder import jsonfinder
from SPARQLWrapper import SPARQLWrapper, JSON

app = Flask(__name__)
CORS(app)
print("Starting model loading...")
model, featurizer, query_plan, device = get_model(prep_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/prepper.pcl',
                                                model_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/best_model.pt',
                                                config_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/model_config.json',
                                                device='cpu')


print("Model loaded successfully.")
print("Loading training query representations...")
log_path = '/SSA/PlanRGCN/data/DBpediaV2/train_sampled.tsv'
training_reps_pcl = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/training_reps.pcl'
if os.path.exists(training_reps_pcl):
    idx_2_hidden, _ = pickle.load(open(training_reps_pcl, 'rb'))
else:
    idx_2_hidden, other = get_training_query_reps(log_path, model, featurizer, query_plan, device)
    pickle.dump((idx_2_hidden, other), open(training_reps_pcl, 'wb'))
idx2text = get_id_to_text(log_path=log_path)

print("Training query representations loaded successfully.")

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama2"
#OLLAMA_MODEL = "phi3:mini"
OLLAMA_MODEL = "qwen3:8b"
#OLLAMA_MODEL ="gpt-oss:20b"

@app.route('/api/runtime_prediction', methods=['POST'])
def runtime_prediction():
    data = request.json
    query = data.get('query')
    lat_vec = get_latent_rep(query, model, featurizer, query_plan, device)
    pred = get_pred_from_lat(lat_vec, model)
    print(f"Query: {query}, Prediction: {pred}")
    return jsonify({'prediction': pred})

@app.route('/api/embeddings', methods=['POST'])
def embeddings():
    data = request.json
    query = data.get('query')
    lat_vec = get_latent_rep(query, model, featurizer, query_plan, device)
    return jsonify({'embeddings': lat_vec.tolist() if hasattr(lat_vec, 'tolist') else lat_vec})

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
    similarity_function = data.get('similarity_function', None)
    # Example: find top 3 similar queries from training set
    lat_vec = get_latent_rep(query, model, featurizer, query_plan, device)
    top_queries = top_x_similar_queries_dot(idx_2_hidden, lat_vec, 3)
    top_queries = [idx2text[idx] for idx in top_queries]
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
                start, end,obj = obj2
                if obj == None:
                    continue
                
                if isinstance(obj, list):
                    if isinstance(obj[0], dict) and 'query_text' in obj[0].keys() and 'explanation' in obj[0].keys():
                        json_obj = obj
                        break
                    break
            #json_res = json_obj if json_obj!= None else ["error", "Invalid response format from LLM"]
        else:
            llm_response = f"Ollama request failed: {response.text}"
            json_res = []
    except Exception as e:
        llm_response = str(e)
        json_res = ["exception", llm_response]

    if json_obj is None:
        return jsonify([json_res, json_obj])
    
    #print(f"LLM Response: {json_obj}")
    return jsonify(json_obj)
    

@app.route('/api/alternative_queries_prompt', methods=['POST'])
def alternative_queries_prompt():
    data = request.json
    query = data.get('query')
    lat_vec = get_latent_rep(query, model, featurizer, query_plan, device)
    top_queries = top_x_similar_queries_dot(idx_2_hidden, lat_vec, 3)
    top_queries = [idx2text[idx] for idx in top_queries]
    prompter = Prompt4LLM(None)
    prompt = prompter.generate(query, 3, sim_queries=top_queries)
    return jsonify({'alternatives': top_queries, 'prompt': prompt})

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
    similarity_function = data.get('similarity_function', None)
    # 1. Predict runtime interval
    lat_vec = get_latent_rep(query, model, featurizer, query_plan, device)
    print(lat_vec)
    pred = get_pred_from_lat(lat_vec, model)
    interval = int(pred) if hasattr(pred, '__int__') else int(pred[0])
    if interval == 2:
        # Slow: return alternatives and prediction
        top_queries = top_x_similar_queries_dot(idx_2_hidden, lat_vec, 3)
        top_queries = [idx2text[idx] for idx in top_queries]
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



if __name__ == '__main__':
    #app.run(host='0.0.0.0', port=5000, debug=True)
    app.run(host='0.0.0.0', port=5000)



