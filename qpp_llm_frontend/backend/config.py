# Configuration settings for the Flask backend
import os

# API URLs
QPP_MODEL_API_URL = os.getenv("QPP_MODEL_API_URL", "http://localhost:5001")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/generate")

# Default LLM Models
DEFAULT_OLLAMA_MODEL = "qwen3:8b"
AVAILABLE_MODELS = [
    "qwen2.5-coder:14b",
    "gemma3:27b-it-qat", 
    "llama3:8b",
    "llama3.2",
    "llama2:latest",
    "phi3:mini",
    "qwen3:8b",
    "gpt-oss:20b",
    "smollm2:360m"
]

# Default LLM Options
DEFAULT_LLM_OPTIONS = {
    "temperature": 0.15,
    "top_p": 0.9,
    "repeat_penalty": 1.07,
    "num_ctx": 8192,
    "num_predict": 512,
    "num_thread": 8,
    "gpu_layers": 999
}

# SPARQL Prefixes
DBPEDIA_PREFIXES = """PREFIX dct: <http://purl.org/dc/terms/>
PREFIX dbp: <http://dbpedia.org/property/>
PREFIX dbo: <http://dbpedia.org/ontology/>
PREFIX dbr: <http://dbpedia.org/resource/>
PREFIX dbc: <http://dbpedia.org/resource/Category:>

"""

# CORS Headers
CORS_HEADERS = {
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
}

# Template Functions
AVAILABLE_TEMPLATE_FUNCTIONS = [
    {
        "name": "build_sparql_optimization_prompt01",
        "description": "build_sparql_optimization_prompt01"
    },
    {
        "name": "template08",
        "description": "Default concise template with structured rules"
    },
    {
        "name": "build_sparql_optimization_prompt", 
        "description": "Specialized optimization prompt with specific SPARQL performance guidance"
    },
    {
        "name": "template02",
        "description": "Basic template focusing on user think time"
    },
    {
        "name": "template03",
        "description": "Enhanced template with specific rules and operator guidance"
    },
    {
        "name": "template03_without_explanations",
        "description": "Template03 variant without explanations"
    },
    {
        "name": "template04_runtime_efficient",
        "description": "Runtime-focused template with detailed optimization rules"
    },
    {
        "name": "template05_runtime_efficient",
        "description": "Runtime-efficient template with JSON format specification"
    },
    {
        "name": "template06_cpu_efficient",
        "description": "CPU-efficient template for performance optimization"
    },
    {
        "name": "template07",
        "description": "Comprehensive template with strict JSON output requirements"
    }
]
