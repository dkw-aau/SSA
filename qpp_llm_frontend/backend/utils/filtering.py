# Utility for filtering training queries based on input query

def filter_training_queries(input_query, training_queries):
    # input_query: The query text to filter against
    # training_queries: List of training queries, each a dictionary with 'id', 'query', and 'embedding' keys
    
    new_t = []
    for t in training_queries:
        #We move all training queries with more than 3 'OPTIONAL' keyword in query text
        if t['query'].count('OPTIONAL') > 3:
            continue
        if len(t['query']) > 500: # Skip queries longer than 500 characters
            continue
        new_t.append(t)
    # This is a placeholder for the filtering logic, which can be customized later.
    # Return all training queries as is

    return new_t
