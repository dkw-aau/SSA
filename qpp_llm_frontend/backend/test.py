from q_recom.prompt_gen import Prompt4LLM
from flask import Flask, request, jsonify
from flask_cors import CORS
from q_recom.latent_repres import get_id_to_text, get_model, get_latent_rep, get_pred_from_lat, get_training_query_reps, top_x_similar_queries_dot
import requests
import pickle, os
from jsonfinder import jsonfinder
import numpy as np

def test_get_latent_rep(model, featurizer, query_plan, device):
    query_text = "SELECT ?s WHERE { ?s <http://dbpedia.org/ontology/birthPlace> <http://dbpedia.org/resource/Paris> }"
    lat_vec = get_latent_rep(query_text, model, featurizer, query_plan, device)
    assert lat_vec is not None, "Latent vector should not be None"
    assert isinstance(lat_vec, np.ndarray), "Latent vector should be a numpy array"
    print("Latent representation test passed.")

def test_alternative_query_api(model, featurizer, query_plan, device):
    OLLAMA_MODEL = "qwen3:8b"
    OLLAMA_URL = "http://localhost:11434/api/generate"
    query = """
    SELECT ?s WHERE { ?s <http://dbpedia.org/ontology/birthPlace> <http://dbpedia.org/resource/Paris> }"""
    
    # Example: find top 3 similar queries from training set
    lat_vec = get_latent_rep(query, model, featurizer, query_plan, device)
    top_queries = top_x_similar_queries_dot(idx_2_hidden, lat_vec, 3)
    top_queries = [idx2text[idx] for idx in top_queries]
    # Build prompt for LLM
    prompter = Prompt4LLM(None)
    prompt = prompter.generate(query, 10, sim_queries=top_queries)
    payload = {
        "model": OLLAMA_MODEL,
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
                    if isinstance(obj[0], dict) and 'query_text' in obj[0] and 'explanation' in obj[0]:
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





if __name__ == "__main__":
    exit()
    model, featurizer, query_plan, device = get_model(prep_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/prepper.pcl',
                                                model_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/best_model.pt',
                                                config_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/model_config.json')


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
    test_alternative_query_api(model, featurizer, query_plan, device)