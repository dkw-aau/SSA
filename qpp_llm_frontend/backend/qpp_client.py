# Utility functions for QPP model interactions
import requests
import json
from typing import List, Dict, Any, Optional, Tuple
from config import QPP_MODEL_API_URL, DBPEDIA_PREFIXES


class QPPModelClient:
    """Client for interacting with the QPP model API"""
    
    def __init__(self, api_url: str = QPP_MODEL_API_URL):
        self.api_url = api_url
    
    def get_runtime_prediction(self, query: str) -> Tuple[bool, Any]:
        """Get runtime prediction for a query"""
        try:
            response = requests.post(f"{self.api_url}/api/runtime_prediction", json={"query": query})
            if response.status_code == 200:
                pred_data = response.json()
                pred = pred_data.get('prediction')
                runtime_interval = int(pred) if hasattr(pred, '__int__') else int(pred[0])
                return True, runtime_interval
            else:
                print(f"Prediction API returned {response.status_code} for query, defaulting to prediction 0")
                return False, 0
        except Exception as e:
            print(f"Error predicting runtime for query: {e}, defaulting to prediction 0")
            return False, 0
    
    def get_top_similar_queries(self, query: str, top_n: int = 3) -> Tuple[bool, List[str], List[str]]:
        """Get top similar queries from QPP model"""
        try:
            response = requests.post(f"{self.api_url}/api/top_similar_queries", 
                                   json={"query": query, "top_n": top_n})
            if response.status_code != 200:
                return False, [], []
            
            data = response.json()
            top_queries_data = data.get('representative_queries', [])
            top_queries = [q.get('query', '') for q in top_queries_data if 'query' in q]
            top_indices = [q.get('id', '') for q in top_queries_data if 'id' in q]
            return True, top_queries, top_indices
        except Exception as e:
            print(f"Error getting similar queries: {e}")
            return False, [], []
    
    def get_embeddings(self, query: str) -> Tuple[bool, Any]:
        """Get embeddings for a query"""
        try:
            response = requests.post(f"{self.api_url}/api/embeddings", json={"query": query})
            if response.status_code == 200:
                return True, response.json().get('embeddings')
            return False, None
        except Exception as e:
            print(f"Error getting embeddings: {e}")
            return False, None
    
    def get_training_queries(self) -> Tuple[bool, List[Dict]]:
        """Get all training queries"""
        try:
            response = requests.get(f"{self.api_url}/api/training_queries")
            if response.status_code == 200:
                return True, response.json().get('training_queries', [])
            return False, []
        except Exception as e:
            print(f"Error getting training queries: {e}")
            return False, []


def add_dbpedia_prefixes(query: str) -> str:
    """Add DBpedia prefixes to a query if not already present"""
    if not query.strip().startswith('PREFIX'):
        return DBPEDIA_PREFIXES + query
    return query


def create_error_response(message: str, details: str = None, status_code: int = 500) -> Tuple[Dict, int]:
    """Create standardized error response"""
    error_data = {'error': message}
    if details:
        error_data['details'] = details
    return error_data, status_code


def validate_query_object(obj: Any) -> bool:
    """Validate that an object is a proper query object"""
    return (obj and isinstance(obj, dict) and 
            'query_text' in obj and 'explanation' in obj)
