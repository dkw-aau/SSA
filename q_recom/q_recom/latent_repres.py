import sys

import torch
import json
from trainer.model import Classifier2RGCN

from graph_construction.query_graph import create_query_graph

from graph_construction.qp.query_plan_path import QueryGraph
import pickle as p
import time
import os
import numpy as np

#This needs to be modifed
def cls_func(lat):
    vec = np.zeros(3)
    if lat < 1:
        vec[0] = 1
    elif (1 < lat) and (lat < 10):
        vec[1] = 1
    elif 10 < lat:
        vec[2] = 1
    return vec

def snap_pred(pred):
    if not isinstance(pred, torch.Tensor):
        pred = torch.tensor(cls_func(pred), dtype=torch.float32)
    return torch.argmax(pred)

def single_qg_con(query_text, featurizer, query_plan):
    try:
        query = query_text
        start = time.time()
        qg = create_query_graph(query, query_plan=query_plan)
        qg.feature(featurizer=featurizer)
        dgl_graph = qg.to_dgl()
        end = time.time()
        qg_time = end - start
        return dgl_graph, qg_time
    except Exception as e:
        return None


from graph_construction.qp.query_plan import QueryPlan

def get_model(prep_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/prepper.pcl',
              model_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/best_model.pt',
              config_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/model_config.json',
              device:str=None):

    config = json.load(open(config_path, 'r'))

    inputd = config['input_d']
    l1 = config['l1']
    l2 = config['l2']
    n_classes = 3

    prepper = p.load(open(prep_path, 'rb'))
    featurizer = prepper.feat
    query_plan = QueryGraph
    QueryPlan.max_relations = 16

    if device is not None:
        device = torch.device(device)
    else:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}")

    if model_path != None:
        dct = torch.load(model_path, weights_only=True)
        model = Classifier2RGCN(inputd, l1, l2, 0.0, n_classes)
        model.load_state_dict(dct['model_state'])
    else:
        model = Classifier2RGCN(inputd, l1, l2, 0.0, n_classes)

    model = model.to(device)
    model.eval()
    return model, featurizer, query_plan, device

def get_latent_rep(query_text, model, featurizer, query_plan, device):
    with torch.no_grad():
        data = single_qg_con(query_text, featurizer, query_plan)
        if data is None:
            return
        qg, dur = data

        feats = qg.ndata['node_features']
        edge_types = qg.edata['rel_type']
        feats = feats.to(device)
        edge_types = edge_types.to(device)
        qg = qg.to(device)
        #pred = model(qg, feats, edge_types)
        lat_vec = model.get_hidden_representation(qg, feats, edge_types) # use this
        #pred = snap_pred(pred)
        #pred = pred.detach().to('cpu').tolist()
        lat_vec = lat_vec.detach().to('cpu').numpy()
        return lat_vec

def get_pred_from_lat(lat_vec, model):
    with torch.no_grad():
        pred = torch.argmax( model.get_prediction_from_hidden(torch.from_numpy(lat_vec)))
        return pred.numpy().item()

import pandas as pd
def get_training_query_reps(log_path, model,featurizer, query_plan, device, pred_in=[0]):
    df = pd.read_csv(log_path, sep='\t')
    idx_2_hidden = {}
    hidden2idx = {}
    for idx, row in df.iterrows():
        query_text = row['queryString']
        q_id = row['id']
        lat_vec = get_latent_rep(query_text, model, featurizer, query_plan, device)
        pred_q = get_pred_from_lat(lat_vec, model)
        if pred_q in pred_in:
            idx_2_hidden[q_id] = lat_vec
            hidden2idx[str(lat_vec)] = q_id
    return idx_2_hidden, hidden2idx

def get_id_to_text(log_path):
    df = pd.read_csv(log_path, sep='\t')
    id2text = {}
    for idx, row in df.iterrows():
        query_text = row['queryString']
        q_id = row['id']
        id2text[q_id] = query_text
    return id2text

from typing import Dict, List

def top_x_similar_queries_dot(
    query_dict: Dict[str, np.ndarray],
    input_vector: np.ndarray,
    X: int
) -> List[str]:
    """
    Finds the top X query IDs with the highest dot product similarity.

    Parameters:
    - query_dict: Dictionary with query IDs as keys and np.ndarray as values.
    - input_vector: A single np.ndarray to compare against.
    - X: Number of top similar queries to return.

    Returns:
    - List of top X query IDs sorted by highest dot product.
    """
    # Compute dot products
    similarities = {
        query_id: np.dot(vec, input_vector.T).item()  # Convert to scalar
        for query_id, vec in query_dict.items()
    }

    # Sort by similarity in descending order and get the top X
    top_queries = sorted(similarities, key=similarities.get, reverse=True)[:X]

    return top_queries

def serialize_topX_queries(path:str, idx_2_hidden:dict, X:int, model:Classifier2RGCN,featurizer, query_plan, device, id2text:dict):
    assert os.path.exists(path)
    with open(os.path.join(path, 'query_text.txt')) as f:
        query_text = f.read()
    lat_vec = get_latent_rep(query_text, model, featurizer, query_plan, device)
    top_qids = top_x_similar_queries_dot(idx_2_hidden, lat_vec, X)
    dot_qs = os.path.join(path, f'dot_sim_{X}')
    os.makedirs(dot_qs, exist_ok=True)
    for top_qid in top_qids:
        qid_path = os.path.join(dot_qs, f'{top_qid[20:]}.txt') if top_qid.startswith('http') else os.path.join(dot_qs, f'{top_qid}.txt')
        with open(qid_path, 'w') as f:
            f.write(id2text[top_qid])

