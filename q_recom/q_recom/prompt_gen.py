
from q_recom.latent_repres import top_x_similar_queries_dot, get_latent_rep, get_model, get_id_to_text


class DataPrep4Prompt:

    def __init__(self,
                 t_query2latent,
                 prep_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/prepper.pcl',
               model_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/best_model.pt',
               config_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/model_config.json',
                 obj_input=False,
                 model = None, featurizer = None, query_plan = None, device = None,
                 ):

        if obj_input:
            self.model, self.featurizer, self.query_plan, self.device = model, featurizer, query_plan, device
        else:
            self.model, self.featurizer, self.query_plan, self.device = get_model(prep_path, model_path, config_path)
        self.t_query2latent = t_query2latent
        self.sim_qs = None

    def get_sim_qs(self, query_text, n_sim_qs):
        latent_emb = get_latent_rep(query_text, self.model, self.featurizer, self.query_plan, self.device)
        sim_qs = top_x_similar_queries_dot(query_dict=self.t_query2latent, input_vector=latent_emb, X=n_sim_qs)
        return sim_qs

    def set_sim_qs(self, query_text, n_sim_qs):
        self.sim_qs = self.get_sim_qs(query_text, n_sim_qs)

    def set_qs_from_ids(self, log_path):
        """Should be called after set_sim_qs"""
        id2text = get_id_to_text(log_path)
        qs = []
        for q in self.sim_qs:
            qs.append(id2text[q])
        self.sim_ids = self.sim_qs
        self.sim_qs = qs




class Prompt4LLM:
    def __init__(self, dat_prep:DataPrep4Prompt):
        self.data_prep = dat_prep

    def template02(self, query, q_string, n):
        return f"""
Context: A user is formulating a query using an iterative process, where the user gradually refines the query until the desired query has been identified. After formulating each query, the user will idly wait for the results, whereas if the query times out no results are returned and the user will have wasted this time.
Your task is to revise the query such that user wastes little time being idle.
\n The user query is:\n
{query}\n
We have already determined that this query is slow, so the user will wait for a long time before the results are visible.
Now, you task is to provide {n} different query formulations that returns in the user think time with focus on the user query.
\n
Examples of fast queries returning in the user thinktime includes the following:
{q_string}

We further want to point out that you should make use of your knowledge of SPARQL operators. E.g., OPTIONALS usually takes longer to compute compared to a regular join in a BGP.

Also note, the only valid operators are OPTIONAL, BGPs, triple patterns, projections of variables, filters and property paths.
\n
"""

    def template03(self, query, q_string, n):
        "THis one is the best so far"
        return f"""
Context: A user is formulating a query using an iterative process, where the user gradually refines the query until the desired query has been identified. After formulating each query, the user will idly wait for the results, whereas if the query times out no results are returned and the user will have wasted this time.
Your task is to revise the query such that user wastes little time being idle.
\n The user query is:\n
```{query}```\n
We have already determined that this query is slow, so the user will wait for a long time before the results are visible.
Now, you task is to provide {n} different query formulations that returns in the user think time with focus on the user query.
A few rules for the query formulations:
1. The query formulation must NOT use "LIMIT", "UNION", "MINUS", "VALUES".
2. For property paths, limit on path lengths can be imposed with the {{lower limit, upper limit}} instead of * or +
3. ensure that the query is valid Virtuoso Openlink Triplesore
\n
Examples of fast queries returning in the user thinktime includes the following:
{q_string}

We further want to point out that you should make use of your knowledge of SPARQL operators. E.g., OPTIONALS usually takes longer to compute compared to a regular join in a BGP.

Also note, the only valid operators are OPTIONAL, BGPs, triple patterns, projections of variables, filters and property paths.
\n
"""
    def template03_without_explanations(self, query, q_string, n):
        return f"""
Context: A user is formulating a query using an iterative process, where the user gradually refines the query until the desired query has been identified. After formulating each query, the user will idly wait for the results, whereas if the query times out no results are returned and the user will have wasted this time.
Your task is to revise the query such that user wastes little time being idle.
\nThe user query is:\n
```{query}```\n
We have already determined that this query is slow, so the user will wait for a long time before the results are visible.
Now, you task is to provide {n} different query formulations that returns in the user think time with focus on the user query. 
The output should be just the query formulations with proper SPARQL formatting in json list with query_text as the field name for each query, and possibly a field 'explanation' for the explanaion. Nothing else beside the json should be outputted.
Please format each SPARQL query formulations using '\\n' and '\\t' for better readability.
A few rules for the query formulations:
1. The query formulation must NOT use "LIMIT", "UNION", "MINUS", "VALUES".
2. For property paths, limit on path lengths can be imposed with the {{lower limit, upper limit}} instead of * or +. If property path is present please consider the operator described in this rule instead.
3. RDF terms are usually more efficiently evaluated compared to variables
4. ensure that the query is valid Virtuoso Openlink Triplestore
5. If filter are present, consider relaxing or removing them.
5.1 Alternative to rule 5. please consider making the filter more specific, for instance ```FILTER (?birthPlace != ?personBirthPlace)`` can become ``` FILTER(STRSTARTS(STR(?birthPlace), "http://dbpedia.org/resource/United_States") && !STRSTARTS(STR(?personBirthPlace), "http://dbpedia.org/resource/United_States"))``` where the filters towards a specific entity.
\n
Examples of fast queries returning in the user thinktime (less than a second) includes the following:
{q_string}

We further want to point out that you should make use of your knowledge of SPARQL operators. E.g., OPTIONALS usually takes longer to compute compared to a regular join in a BGP.

Also note, the only valid operators are OPTIONAL, BGPs, triple patterns, projections of variables, filters and property paths.
\n
"""

    def template04_runtime_efficient(self, query, q_string, n):
        return f"""
    Context: A user is formulating a SPARQL query using an iterative process, gradually refining it until the desired result is obtained. After formulating each query, the user waits for results. If a query times out or runs for too long, the user wastes time.

    Your task is to revise the given query so that it returns results within the user's think time, minimizing idle waiting.

    \nThe user query is:\n
    ```{query}```\n
    This query is known to be slow and may time out or take too long to be useful.

    Now, your task is to provide {n} alternative query formulations that are structurally similar but execute faster, ideally within a few seconds. Preserve the user’s intent and focus on optimizing performance.

    The output must be a JSON list, where each item is an object with:
    - a `"query_text"` field containing a SPARQL query string,
    - an optional `"explanation"` field with a brief justification of the reformulation.

    Format each SPARQL query using `\\n` and `\\t` for better readability.

    Please follow these rules:

    1. Do **not** use the following operators: `LIMIT`, `UNION`, `MINUS`, or `VALUES`.
    2. If the original query contains a **property path**, preserve it. If the path uses unbounded length operators like `*` or `+`, consider replacing it with a bounded path using `{{min, max}}` syntax (e.g., `dbo:parent{{1, 3}}`).
    3. Prefer matching **explicit RDF terms** (e.g., known IRIs) over unbound variables when possible.
    4. Ensure compatibility with the **Virtuoso Openlink Triplestore**.
    5. Optimize FILTER expressions:
        - Replace general string functions (like `STRSTARTS`, `CONTAINS`, etc.) with direct triple patterns when applicable.
        - If a FILTER is necessary, make it more selective using concrete IRI comparisons or type constraints.
    6. Avoid OPTIONALs unless strictly necessary for correctness. OPTIONALs are usually more expensive than regular joins.
    7. Only use the following SPARQL constructs: Basic Graph Patterns (BGPs), FILTERs, projections, OPTIONALs (sparingly), and property paths with bounded length if needed.

    Here are examples of fast-performing queries (executing under 1 second):

    {q_string}

    Use these examples and the original query to guide your revisions. The revised queries should aim for improved structure and performance while remaining faithful to the original intent.
    \n
    """

    def template05_runtime_efficient(self, query, q_string, n):
        return f"""
    Context: A user is formulating a SPARQL query using an iterative process, gradually refining it until the desired result is obtained. After formulating each query, the user waits for results. If a query times out or runs for too long, the user wastes time.

    Your task is to revise the given query so that it returns results within the user's think time, minimizing idle waiting.

    \nThe user query is:\n
    ```{query}```\n
    This query is known to be slow and may time out or take too long to be useful.

    Now, your task is to provide {n} alternative query formulations that are structurally similar but execute faster, ideally within a few seconds. Preserve the user’s intent and focus on optimizing performance.

    The output must be a JSON list, where each item is an object with:
    - a `"query_text"` field containing a SPARQL query string,
    - an `"explanation"` field with a brief justification of the reformulation.
    For instance:
    ```json
    [{{'query_text': 'SELECT ?s WHERE {{ ?s a <http://dbpedia.org/ontology/Person> }}', 'explanation': 'This query is ...'}}]
    ```

    Format each SPARQL query using `\\n` and `\\t` for better readability.

    Please follow these rules:

    1. Do **not** use the following operators: `LIMIT`, `UNION`, `MINUS`, or `VALUES`.
    2. If the original query contains a **property path**, preserve it. If the path uses unbounded length operators like `*` or `+`, consider replacing it with a bounded path using `{{min, max}}` syntax (e.g., `dbo:parent{{1, 3}}`).
    3. Prefer matching **explicit RDF terms** (e.g., known IRIs) over unbound variables when possible.
    4. Ensure compatibility with the **Virtuoso Openlink Triplestore**.
    5. Optimize FILTER expressions:
        - Replace general string functions (like `STRSTARTS`, `CONTAINS`, etc.) with direct triple patterns when applicable.
        - If a FILTER is necessary, make it more selective using concrete IRI comparisons or type constraints.
    6. Avoid OPTIONALs unless strictly necessary for correctness. OPTIONALs are usually more expensive than regular joins.
    7. Only use the following SPARQL constructs: Basic Graph Patterns (BGPs), FILTERs, projections, OPTIONALs (sparingly), and property paths with bounded length if needed.

    Here are examples of fast-performing queries (executing under 1 second):

    {q_string}

    Use these examples and the original query to guide your revisions. The revised queries should aim for improved structure and performance while remaining faithful to the original intent.
    \n
    """
    def template06_cpu_efficient(self, query, q_string, n):
        return f"""
    Your task is to revise a given query so that it returns results within the user's think time, minimizing idle waiting.
    \nThe user query is:\n
    ```{query}```\n
    This query is slow.

    Now, your task is to provide {n} alternative query formulations that are execute faster, ideally within a few seconds. Preserve the user’s intent and focus on optimizing performance.

    The output must be a JSON list, where each item is an object with:
    - a `"query_text"` field containing a SPARQL query string,
    - an `"explanation"` field with a brief justification of the reformulation.

    Please follow these rules:
    1. Do **not** use the following operators: `LIMIT`, `UNION`, `MINUS`, or `VALUES`.
    2. If the original query contains a **property path**, preserve it. If the path uses unbounded length operators like `*` or `+`, consider replacing it with a bounded path using `{{min, max}}` syntax (e.g., `dbo:parent{{1, 3}}`).
    3. Prefer matching **explicit RDF terms** (e.g., known IRIs) over unbound variables when possible.
    4. Ensure compatibility with the **Virtuoso Openlink Triplestore**.
    5. Optimize FILTER expressions:
        - Replace general string functions (like `STRSTARTS`, `CONTAINS`, etc.) with direct triple patterns when applicable.
        - If a FILTER is necessary, make it more selective using concrete IRI comparisons or type constraints.
    6. Avoid OPTIONALs unless strictly necessary for correctness. OPTIONALs are usually more expensive than regular joins.
    7. Only use the following SPARQL constructs: Basic Graph Patterns (BGPs), FILTERs, projections, OPTIONALs (sparingly), and property paths with bounded length if needed.

    Here are examples of fast-performing queries (executing under 1 second):
    {q_string}

    Use these examples and the original query to guide your revisions.
    \n
    """
    
    
    def template07(self, query, q_string, n):
        return f"""
Context: A user is formulating a SPARQL query using an iterative process, gradually refining it until the desired result is obtained. After formulating each query, the user waits for results. If a query times out or runs for too long, the user wastes time.
The user query is:
    ```{query}```
This query is known to be slow and may time out or take too long to be useful.

Your task is to provide {n} alternative queries that are structurally similar but execute faster, ideally within a few seconds. Preserve the user’s intent and focus on optimizing performance.

Format each SPARQL query using `\\n` and `\\t` for better readability.

Please follow these rules:

1. Do **not** use the following operators: `LIMIT`, `UNION`, `MINUS`, or `VALUES`.
2. If the original query contains a **property path**, preserve it. If the path uses unbounded length operators like `*` or `+`, consider replacing it with a bounded path using `{{min, max}}` syntax (e.g., `dbo:parent{{1, 3}}`).
3. Prefer matching **explicit RDF terms** (e.g., known IRIs) over unbound variables when possible.
4. Ensure compatibility with the **Virtuoso Openlink Triplestore**.
5. Optimize FILTER expressions:
    - Replace general string functions (like `STRSTARTS`, `CONTAINS`, etc.) with direct triple patterns when applicable.
    - If a FILTER is necessary, make it more selective using concrete IRI comparisons or type constraints.
6. Avoid OPTIONALs unless strictly necessary for correctness. OPTIONALs are usually more expensive than regular joins.
7. Only use the following SPARQL constructs: Basic Graph Patterns (BGPs), FILTERs, projections, OPTIONALs (very sparingly), and property paths with bounded length if needed.

Here are examples of fast-performing queries (executing under 1 second):

    {q_string}

Use these examples and the original query to guide your revised {n} alternative queries. The revised queries should aim for improved structure and performance while remaining faithful to the original intent.
    
The output format must be a JSON list, where each item is an object with:
- a `"query_text"` field containing a SPARQL query string,
- an `"explanation"` field with a brief justification of the reformulation.
An example is [{{'query_text': 'SELECT ?s WHERE {{ ?s a <http://dbpedia.org/ontology/Person> }}', 'explanation': 'This query is ...'}}] .
Please, do not output anything else than the JSON list with the query_text and explanation fields!
    """

    def generate(self, query, n, sim_queries=None) -> str:
        """creates prompt for LLM"""
        if self.data_prep is None:
            q_string = ""
            for q in sim_queries:
                q_string += f"\n```\n{q}\n```"
            return self.template07(query, q_string, n)
        else:
            q_string = ""
            for q in self.data_prep.sim_qs:
                q_string += f"\n```\n{q}\n```"
            return self.template07(query, q_string, n)



def get_sim_qs(query_text, t_query2latent,
               n_sim_qs = 5,
               prep_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/prepper.pcl',
               model_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/best_model.pt',
               config_path = '/SmartSPARQLAdvisor/PlanRGCN/data/DBpediaV2/plan23_10_2024/model_config.json',
):

    latent_emb = None
    model, featurizer, query_plan, device = get_model(prep_path, model_path, config_path)
    latent_emb = get_latent_rep(query_text, model, featurizer, query_plan, device)
    sim_qs = top_x_similar_queries_dot(query_dict=t_query2latent, input_vector=latent_emb, X=n_sim_qs)
