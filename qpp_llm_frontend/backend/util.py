def make_llm_payload(model, prompt, system="Output ONLY a JSON list of object with 'query_text' being a valid SPARQL 1.1 query and 'explanation' being a human-readable explanation of the query. No explanations."):
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False
    }
    if system is not None:
        payload["system"] = system
    payload["options"] = {
        "temperature": 0.15,
        "top_p": 0.9,
        "repeat_penalty": 1.07,
        "num_ctx": 8192,
        "num_predict": 512,
        "num_thread": 8,
        "gpu_layers": 999
    }
    return payload