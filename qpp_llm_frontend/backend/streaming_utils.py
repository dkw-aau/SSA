# Streaming utilities for processing LLM responses
import json
from typing import List, Dict, Any
from util import extract_python_objects_balanced
from qpp_client import QPPModelClient, add_dbpedia_prefixes, validate_query_object


class StreamingProcessor:
    """Handles streaming response processing for alternative queries"""
    
    def __init__(self, qpp_client: QPPModelClient = None):
        self.qpp_client = qpp_client or QPPModelClient()
        self.accumulated_text = ""
        self.current_objects = []
    
    def reset(self):
        """Reset processor state for new request"""
        self.accumulated_text = ""
        self.current_objects = []
    
    def process_chunk(self, chunk_text: str) -> List[Dict]:
        """Process a chunk of streaming text and return new objects found"""
        self.accumulated_text += chunk_text
        
        # Try to extract complete objects from accumulated text
        new_objects = self._extract_objects_from_text(self.accumulated_text)
        
        # Return only the objects we haven't processed yet
        if len(new_objects) > len(self.current_objects):
            newly_found = new_objects[len(self.current_objects):]
            processed_objects = []
            
            for obj in newly_found:
                if validate_query_object(obj):
                    processed_obj = self._process_query_object(obj)
                    processed_objects.append(processed_obj)
                    self.current_objects.append(processed_obj)
            
            return processed_objects
        
        return []
    
    def finalize(self, target_count: int) -> List[Dict]:
        """Final processing to extract any remaining objects"""
        final_objects = self._extract_objects_from_text(self.accumulated_text)
        
        if len(final_objects) > len(self.current_objects):
            newly_found = final_objects[len(self.current_objects):target_count]
            processed_objects = []
            
            for obj in newly_found:
                if validate_query_object(obj):
                    processed_obj = self._process_query_object(obj)
                    processed_objects.append(processed_obj)
                    self.current_objects.append(processed_obj)
            
            return processed_objects
        
        return []
    
    def _extract_objects_from_text(self, text: str) -> List[Dict]:
        """Extract objects from accumulated text"""
        try:
            return extract_python_objects_balanced(text)
        except Exception as e:
            print(f"Error extracting objects: {e}")
            return []
    
    def _process_query_object(self, obj: Dict) -> Dict:
        """Process a single query object (add prefixes, get prediction)"""
        # Add DBpedia prefixes
        obj['query_text'] = add_dbpedia_prefixes(obj['query_text'])
        
        # Get runtime prediction
        success, prediction = self.qpp_client.get_runtime_prediction(obj['query_text'])
        obj['runtime_prediction'] = prediction
        
        return obj


def create_streaming_data(data_type: str, **kwargs) -> str:
    """Create formatted streaming data for Server-Sent Events"""
    data = {"type": data_type, **kwargs}
    return f"data: {json.dumps(data)}\n\n"
