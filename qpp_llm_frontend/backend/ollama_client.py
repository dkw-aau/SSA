# Ollama LLM client for handling streaming and non-streaming requests
import requests
import json
from typing import Dict, Any, Generator, Optional
from config import OLLAMA_URL, DEFAULT_OLLAMA_MODEL, DEFAULT_LLM_OPTIONS


class OllamaClient:
    """Client for interacting with Ollama LLM API"""
    
    def __init__(self, api_url: str = OLLAMA_URL):
        self.api_url = api_url
        self.default_model = DEFAULT_OLLAMA_MODEL
        self.default_options = DEFAULT_LLM_OPTIONS.copy()
    
    def create_payload(self, prompt: str, model: str = None, system: str = None, 
                      options: Dict = None, stream: bool = False) -> Dict[str, Any]:
        """Create payload for Ollama API request"""
        return {
            "model": model or self.default_model,
            "prompt": prompt,
            "system": system,
            "stream": stream,
            "options": options or self.default_options
        }
    
    def send_streaming_request(self, payload: Dict) -> Generator[Dict, None, None]:
        """Send streaming request to Ollama and yield parsed chunks"""
        try:
            response = requests.post(self.api_url, json=payload, stream=True)
            if response.status_code == 200:
                for line in response.iter_lines():
                    if line:
                        try:
                            chunk_data = json.loads(line.decode('utf-8'))
                            yield {
                                "type": "chunk",
                                "text": chunk_data.get("response", ""),
                                "done": chunk_data.get("done", False)
                            }
                            if chunk_data.get("done", False):
                                break
                        except json.JSONDecodeError:
                            continue
            else:
                yield {
                    "type": "error",
                    "error": f"Ollama request failed: {response.text}"
                }
        except Exception as e:
            yield {
                "type": "error", 
                "error": str(e)
            }
    
    def send_request(self, payload: Dict) -> Dict[str, Any]:
        """Send non-streaming request to Ollama"""
        try:
            response = requests.post(self.api_url, json=payload)
            if response.status_code == 200:
                return {"success": True, "result": response.json().get("response", "")}
            else:
                return {"success": False, "error": f"Ollama request failed: {response.text}"}
        except Exception as e:
            return {"success": False, "error": str(e)}
