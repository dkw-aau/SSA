
from flask import Flask, request, jsonify
from flask_cors import CORS
from q_recom.latent_repres import get_id_to_text, get_model, get_latent_rep, get_pred_from_lat, get_training_query_reps, top_x_similar_queries_dot
import pickle, os
import numpy as np

from utils.filtering import filter_training_queries

app = Flask(__name__)
CORS(app)

print("Starting model loading...")
model, featurizer, query_plan, device = get_model(
    prep_path = '/SSA/PlanRGCN/data/DBpediaV2/plan23_10_2024/prepper.pcl',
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

print(f"Loading {len(idx2text)} training queries and their embeddings...")
queries = []
for idx in idx_2_hidden.keys():
    # idx2text: id -> query text
    # idx_2_hidden: id -> embedding (numpy or list)
    query_text = idx2text[idx]
    embding = idx_2_hidden[idx]
    id = idx
    queries.append({'id': id, 'query': query_text, 'embedding': embding.tolist() if hasattr(embding, 'tolist') else list(embding)})
print("Training queries loaded successfully.")

print(f"Filtering training queries...")
all_qpp_queries = queries
filtered_queries = filter_training_queries("", all_qpp_queries)
# Build id->embedding dict for all available training queries
id2embedding = {q['id']: np.array(q['embedding']) for q in filtered_queries if 'embedding' in q}
# Build id->query text dict for all available training queries
id2text = {q['id']: q['query'] for q in filtered_queries}
# Filter to only those in the provided training_queries
filtered_ids = [q['id'] for q in filtered_queries]
filtered_id2embedding = {k: v for k, v in id2embedding.items() if k in filtered_ids}
print(f"Filtered training queries to {len(filtered_id2embedding)} entries.")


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


@app.route('/api/training_queries', methods=['GET'])
def training_queries():
    # idx2text: id -> query text
    # idx_2_hidden: id -> embedding (numpy or list)
    return jsonify({'training_queries': queries})

@app.route('/api/top_similar_queries', methods=['POST'])
def top_similar_queries():
    try:
        data = request.json
        input_query = data.get('query', '')
        num_representative = int(data.get('top_n', 3))
        # Get embedding for input_query
        input_embedding = get_latent_rep(input_query, model, featurizer, query_plan, device)
        # Use top_x_similar_queries_dot
        
        top_ids = top_x_similar_queries_dot(filtered_id2embedding, input_embedding, num_representative)
        print(top_ids)
        representatives = [{"id": tid, "query": id2text[tid]} for tid in top_ids if tid in id2text]
        return jsonify({"representative_queries": representatives})
    except Exception as e:
        return jsonify({'error': str(e)}), 500



if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)
