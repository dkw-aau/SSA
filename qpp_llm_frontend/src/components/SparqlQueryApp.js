import { useState, useEffect, useRef } from "react";
import '../App.css';
import FastQueryResponse from "./FastQueryResponse";
import SlowQueryResponse from "./SlowQueryResponse";
import SlowButFast from "./SlowButFast";
import LoadingComponent from "./LoadingComponent";
import { spfmt } from 'sparql-formatter';
import {alternativeQueryMap} from "./data2"

const TRIPLESTORE_URL = "http://localhost:8890/sparql";




function hashStringIgnoreSpaces(str) {
    return normalizeWhitespace(str); // Convert BigInt to string to ensure determinism across environments
}
function normalizeWhitespace(str) {
    return str.replace(/\s+/g, ' ').trim();
}

let intervalMapper = {
    "fast" : "[0 secs - 50.83 secs]",
    "med"  : "[0.04 secs - 50.83 secs]",
    "slow"  : "[50.83 secs - 120 secs (timeout)]"
}

function extractQueryText(queryMap) {
  const result = {};

  for (const [key, queries] of Object.entries(queryMap)) {
    //result[key] = queries.map(query => formatSPARQLQuery(query.query_text));
    result[key] = queries.map(query => query);
  }

  return result;
}

// Helper to evaluate SPARQL query at triplestore via backend proxy
async function evaluateSparqlQuery(endpoint, query) {
    try {
        const response = await fetch('http://localhost:5000/api/proxy_sparql', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint, query })
        });
        if (!response.ok) throw new Error('SPARQL endpoint error');
        return await response.json();
    } catch (e) {
        return { error: e.message };
    }
}

function SparqlQueryApp() {
    const [query, setQuery] = useState("");
    const [graphIri, setGraphIri] = useState(TRIPLESTORE_URL);
    const [qppModel, setQppModel] = useState("PlanRGCN");
    const [LLM, setLLM] = useState("GPT4o");
    const [evaluationResult, setEvaluationResult] = useState(null);
    const [alternativeQueries, setAlternativeQueries] = useState([]);
    const [expectedRuntime, setExpectedRuntime] = useState("");
    const [loading, setLoading] = useState(false); // Add loading state
    const [runtimeDuration, setRuntimeDuration] = useState(0);
    const [queryResults, setQueryResults] = useState(null);
    const timerRef = useRef(null);
    const runningQueryRef = useRef(0); // Track the current query execution

    const handleQueryChange = (e) => setQuery(e.target.value);
    const handleGraphIriChange = (e) => setGraphIri(e.target.value);
    const handleQppModelChange = (e) => setQppModel(e.target.value);
    const handleLLMModelChange = (e) => setLLM(e.target.value);

    const handleSelectQuery = (newQuery) => {
        setQuery(newQuery);
        setEvaluationResult(null);
        setAlternativeQueries([]);
        setExpectedRuntime("");
    };

    const executeQuery = async () => {
        setEvaluationResult(null);
        setLoading(true);
        setAlternativeQueries([]);
        setExpectedRuntime("");
        setRuntimeDuration(0);
        setQueryResults(null);
        runningQueryRef.current += 1; // Increment for each new query
        const thisQueryId = runningQueryRef.current;
        try {
            // 1. Predict runtime interval
            const condRes = await fetch('http://localhost:5000/api/conditional_query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query,
                    LLM,
                    similarity_function: qppModel
                })
            });
            const condData = await condRes.json();
            const interval = condData.runtime_interval;
            if (interval === 2) {
                // SLOW: fetch alternatives and show SlowQueryResponse
                setExpectedRuntime("slow");
                setAlternativeQueries(condData.alternatives || []);
                setLoading(false);
                setEvaluationResult("slow");
            } else {
                // FAST: evaluate at triplestore, show loading
                setExpectedRuntime("fast");
                let timedOut = false;
                let timer;
                let finished = false;
                const evalPromise = (async () => {
                    const start = Date.now();
                    const res = await evaluateSparqlQuery(graphIri, query);
                    const duration = (Date.now() - start) / 1000;
                    if (runningQueryRef.current === thisQueryId) {
                        setRuntimeDuration(duration);
                        finished = true;
                        // If SlowButFast is already shown, update to FastQueryResponse
                        setLoading(false);
                        setQueryResults(res);
                        setEvaluationResult("fast");
                    }
                    return { res, duration };
                })();
                // Timeout logic for >20s
                const timeoutPromise = new Promise(resolve => {
                    timer = setTimeout(() => {
                        timedOut = true;
                        resolve(null);
                    }, 20000);
                });
                const result = await Promise.race([evalPromise, timeoutPromise]);
                clearTimeout(timer);
                if (timedOut && !finished) {
                    // Fetch alternatives while still showing loading
                    const altRes = await fetch('http://localhost:5000/api/alternative_queries', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            query,
                            LLM,
                            similarity_function: qppModel
                        })
                    });
                    const altData = await altRes.json();
                    setAlternativeQueries(altData.alternatives || altData || []);
                    setLoading(false);
                    setEvaluationResult("slowButFast");
                }
            }
        } catch (err) {
            setLoading(false);
            setEvaluationResult("error");
        }
    };
    

    const resetQuery = () => {
        setQuery("");
        setEvaluationResult(null);
        setAlternativeQueries([]);
        setQppModel("");
        setExpectedRuntime("");
        setLoading(false); // Reset loading state
    };

    // Live update runtimeDuration while loading
    useEffect(() => {
        if (loading) {
            setRuntimeDuration(0); // Reset to 0 on new loading
            timerRef.current = setInterval(() => {
                setRuntimeDuration(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(timerRef.current);
        }
        return () => clearInterval(timerRef.current);
    }, [loading]);

    return (
        <div className="sparql-editor">
            <h1>Smart SPARQL Advisor</h1>

            <label>
                Endpoint URL
                <input type="text" value={graphIri} onChange={handleGraphIriChange} style={{ maxWidth: '975px' }} />
            </label>

            <label>
                Select Similarity Function
                <select value={qppModel} onChange={handleQppModelChange} >
                    <option value="">--Select a Similarity Function--</option>
                    <option value="Dot Product Sim">Dot Product Sim</option>
                    <option value="Cosine Similarity">Cosine Similarity</option>
                </select>
            </label>
            <label>
                Select LLM
                <select value={LLM} onChange={handleLLMModelChange} >
                    <option value="phi3:mini">phi3:mini</option>
                    <option value="llama2">llama2</option>
                    <option value="qwen3:8b">qwen3:8b</option>
                </select>
            </label>

            <label>
                Query Text
                <textarea value={query} onChange={handleQueryChange} placeholder="Insert SPARQL query" style={{ maxWidth: '975px' }} />
            </label>

            <div className="buttons">
                <button className="execute-btn" onClick={executeQuery}>Evaluate Query</button>
                {evaluationResult === "slow" && (
                    <button className="evaluate-anyway-btn" onClick={() => setEvaluationResult("fast")}>
                        Evaluate Anyway
                    </button>
                )}
                <button className="reset-btn" onClick={resetQuery}>Reset</button>
            </div>

            {loading && <LoadingComponent runtime={runtimeDuration} />}


            {evaluationResult === "fast" && !loading && (
                <FastQueryResponse
                    expectedRuntime={intervalMapper[expectedRuntime]}
                    actualRT={runtimeDuration}
                    rs={queryResults}
                />
            )}
            {evaluationResult === "slowButFast" && (
                <SlowButFast
                    expectedRuntime={intervalMapper[expectedRuntime]}
                    alternativeQueries={alternativeQueries}
                    onSelectQuery={handleSelectQuery}
                />
            )}
            {evaluationResult === "slow" && !loading && (
                <SlowQueryResponse
                    expectedRuntime={intervalMapper[expectedRuntime]}
                    alternativeQueries={alternativeQueries}
                    onSelectQuery={handleSelectQuery}
                />
            )}
        </div>
    );
}

export default SparqlQueryApp;
