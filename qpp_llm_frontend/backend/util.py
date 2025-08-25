from q_recom.prompt_gen import Prompt4LLM, build_sparql_optimization_prompt, build_sparql_optimization_prompt01
from utils.filtering import filter_training_queries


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


def make_prompt(query, top_queries, n=3, template_function=None):
    """
    Generate a prompt using the specified template function.
    
    Args:
        query: The input query
        top_queries: List of similar queries for context
        n: Number of alternative queries to generate
        template_function: Name of the template function to use
    
    Returns:
        Generated prompt string
    """
    if template_function:
        return make_prompt_with_template(query, top_queries, n, template_function)
    else:
        # Default behavior - use Prompt4LLM.generate
        prompter = Prompt4LLM(None)
        return prompter.generate(query, n, sim_queries=top_queries)


def make_prompt_with_template(query, top_queries, n, template_function):
    """
    Generate a prompt using a specific template function based on the function name.
    
    Args:
        query: The input query
        top_queries: List of similar queries for context
        n: Number of alternative queries to generate
        template_function: Name of the template function to use
    
    Returns:
        Generated prompt string
    """
    # Format the top queries as a string
    q_string = ""
    for q in top_queries:
        q_string += f"\n```\n{q}\n```"
    
    # Switch statement using match based on template function name
    match template_function:
        case "build_sparql_optimization_prompt":
            return build_sparql_optimization_prompt(query, q_string, n)
        case "build_sparql_optimization_prompt01":
            return build_sparql_optimization_prompt01(query, q_string, n)
        case "template02":
            prompter = Prompt4LLM(None)
            return prompter.template02(query, q_string, n)
        case "template03":
            prompter = Prompt4LLM(None)
            return prompter.template03(query, q_string, n)
        case "template03_without_explanations":
            prompter = Prompt4LLM(None)
            return prompter.template03_without_explanations(query, q_string, n)
        case "template04_runtime_efficient":
            prompter = Prompt4LLM(None)
            return prompter.template04_runtime_efficient(query, q_string, n)
        case "template05_runtime_efficient":
            prompter = Prompt4LLM(None)
            return prompter.template05_runtime_efficient(query, q_string, n)
        case "template06_cpu_efficient":
            prompter = Prompt4LLM(None)
            return prompter.template06_cpu_efficient(query, q_string, n)
        case "template07":
            prompter = Prompt4LLM(None)
            return prompter.template07(query, q_string, n)
        case "template08":
            prompter = Prompt4LLM(None)
            return prompter.template08(query, q_string, n)
        case _:
            # Default to template08 if unknown function name
            prompter = Prompt4LLM(None)
            return prompter.template08(query, q_string, n)


def extract_alternative_queries(llm_response):
    from jsonfinder import jsonfinder
    """
    Extracts alternative queries from the LLM response.
    Expects a JSON-like structure in the response.
    """
    json_res = [x for x in jsonfinder(llm_response)]
    json_obj = None
    for obj2 in json_res:
        start, end, obj = obj2
        if obj is None:
            continue
        
        if isinstance(obj, list):
            if isinstance(obj[0], dict) and 'query_text' in obj[0] and 'explanation' in obj[0]:
                json_obj = obj
                break
            break
    return json_obj if json_obj is not None else ["error", "Invalid response format from LLM"]


def extract_python_objects_balanced(text):
    """
    Extract Python objects using balanced brace matching.
    More reliable for complex nested structures.
    """
    objects = []
    brace_level = 0
    start_pos = None
    
    for i, char in enumerate(text):
        if char == '{':
            if brace_level == 0:
                start_pos = i
            brace_level += 1
        elif char == '}':
            brace_level -= 1
            if brace_level == 0 and start_pos is not None:
                obj_text = text[start_pos:i+1]
                
                # Quick check if it contains both required keys
                if 'query_text' in obj_text and 'explanation' in obj_text:
                    try:
                        import ast
                        obj = ast.literal_eval(obj_text)
                        if isinstance(obj, dict) and 'query_text' in obj and 'explanation' in obj:
                            objects.append(obj)
                    except:
                        continue
                        
                start_pos = None
    
    return objects
if __name__ == "__main__":
    test_llm_response = '''Here are three alternative SPARQL queries that aim to improve performance while preserving the original intent:                                                                                                                           
                                                                                                                    
```                                                                                                                 
[                                                         
  {                                                       
    "query_text": """                                     
      PREFIX dbr: <http://dbpedia.org/resource/>          
      PREFIX dbo: <http://dbpedia.org/ontology/>          
      SELECT ?anc ?place WHERE {                                                                                    
        ?person dbo:parent{1,2} ?anc .                                                                              
        ?person dbo:birthPlace ?personBirthPlace .                                                                  
        FILTER (?place != ?personBirthPlace) .                                                                                                                                                                                            
        ?anc dbo:birthPlace ?place                                                                                  
      }                                                                                                                                                                                                                                   
    """,                                                  
    "explanation": "Replaced unbounded property path with a bounded one (dbo:parent{1,2}) to reduce the number of possible solutions."
  },                                                                                                                
  {                                                       
    "query_text": """                                     
      PREFIX dbr: <http://dbpedia.org/resource/>          
      PREFIX dbo: <http://dbpedia.org/ontology/>          
      SELECT ?anc ?place WHERE {                          
        ?person dbo:parent* [dbo:birthPlace ?anc] .       
        ?person dbo:birthPlace ?personBirthPlace .                                                                  
        FILTER (?place != ?personBirthPlace) .                                                                      
        ?anc dbo:birthPlace ?place                                                                                  
      }                                                                                                                                                                                                                                   
    """,                                                                                                            
    "explanation": "Replaced unbounded property path with a bounded one using an anonymous node and fixed the parent-child relationship."
  },                                                      
  {                                                       
    "query_text": """                                     
      PREFIX dbr: <http://dbpedia.org/resource/>
      PREFIX dbo: <http://dbpedia.org/ontology/>
      SELECT ?anc ?place WHERE {
        ?person dbo:parent* ( ?anc ) .
        ?person dbo:birthPlace ?personBirthPlace .
        FILTER (?place != ?personBirthPlace) .
        ?anc dbo:birthPlace ?place
      }                                                   
    """,                                                  
    "explanation": "Replaced unbounded property path with a bounded one using an anonymous node and removed unnecessary variables."
  }                                                       
]                                                         
```                                                       

These revised queries aim to improve performance by:

1. Replacing the unbounded `dbo:parent+` property path with a bounded one using `{min, max}` syntax.                 
2. Using an anonymous node to fix the parent-child relationship and reduce the number of possible solutions.         
3. Removing unnecessary variables and optimizing FILTER expressions.                                                 

These queries should execute faster than the original query while preserving the original intent.'''
    
    extracted_queries = extract_python_objects_balanced(test_llm_response)
    print(extracted_queries)

