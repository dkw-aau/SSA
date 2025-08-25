import { useState, useEffect, useRef } from "react";
import '../App.css';
import FastQueryResponse from "./FastQueryResponse";
import SlowQueryResponse from "./SlowQueryResponse";
import LoadingComponent from "./LoadingComponent";

const TRIPLESTORE_URL = "http://localhost:8890/sparql";
// Timeout in seconds before a "fast" query is considered unexpectedly slow
const SLOW_BUT_FAST_TIMEOUT_SECONDS = 20;


let intervalMapper = {
    "fast" : "[0 secs - 50.83 secs]",
    "med"  : "[0.04 secs - 50.83 secs]",
    "slow"  : "[50.83 secs - 120 secs (timeout)]"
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

// Helper function to format SPARQL queries with proper indentation and newlines
function formatSparqlQuery(queryText) {
    if (!queryText || typeof queryText !== 'string') {
        return queryText;
    }

    // Remove excessive whitespace and normalize
    let formatted = queryText.trim();
    
    // Handle common SPARQL formatting issues
    
    // 1. Add newlines after major SPARQL keywords if they don't already exist
    const keywords = [
        'PREFIX', 'SELECT', 'CONSTRUCT', 'ASK', 'DESCRIBE', 
        'FROM', 'WHERE', 'OPTIONAL', 'UNION', 'FILTER', 
        'GROUP BY', 'ORDER BY', 'LIMIT', 'OFFSET', 'BIND'
    ];
    
    keywords.forEach(keyword => {
        // Add newline before keyword if it's not at the start and doesn't already have one
        const regex = new RegExp(`([^\\n\\s])\\s+(${keyword})\\s+`, 'gi');
        formatted = formatted.replace(regex, '$1\n$2 ');
    });
    
    // 2. Format WHERE clause braces
    formatted = formatted.replace(/\s*{\s*/g, ' {\n  ');
    formatted = formatted.replace(/\s*}\s*/g, '\n}');
    
    // 3. Add proper spacing around dots and semicolons in triple patterns
    formatted = formatted.replace(/(\w)\s*\.\s*(\w)/g, '$1 . $2');
    formatted = formatted.replace(/(\w)\s*;\s*/g, '$1 ;\n    ');
    
    // 4. Format OPTIONAL blocks
    formatted = formatted.replace(/OPTIONAL\s*{/gi, 'OPTIONAL {\n    ');
    
    // 5. Format FILTER expressions
    formatted = formatted.replace(/FILTER\s*\(/gi, 'FILTER (');
    
    // 6. Add proper indentation
    const lines = formatted.split('\n');
    let indentLevel = 0;
    const indentedLines = lines.map(line => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        
        // Decrease indent for closing braces
        if (trimmed.includes('}')) {
            indentLevel = Math.max(0, indentLevel - 1);
        }
        
        // Apply current indentation
        let indented = '  '.repeat(indentLevel) + trimmed;
        
        // Special indentation for specific patterns
        if (trimmed.match(/^\?[\w\s]+[.;]/)) {
            // Triple pattern continuation
            indented = '  '.repeat(indentLevel + 1) + trimmed;
        }
        
        // Increase indent for opening braces
        if (trimmed.includes('{')) {
            indentLevel++;
        }
        
        return indented;
    });
    
    // 7. Clean up formatting
    formatted = indentedLines
        .join('\n')
        .replace(/\n\s*\n\s*\n/g, '\n\n') // Max 2 consecutive newlines
        .replace(/^\s*\n+/, '') // Remove leading newlines
        .replace(/\n+\s*$/, ''); // Remove trailing newlines
    
    // 8. Ensure proper spacing around operators
    formatted = formatted.replace(/([^<>!=])(=)([^=])/g, '$1 $2 $3');
    formatted = formatted.replace(/([^!<>])(<|>)([^=])/g, '$1 $2 $3');
    
    // 9. Format PREFIX declarations properly
    formatted = formatted.replace(/PREFIX\s+(\w+):\s*<([^>]+)>/gi, 'PREFIX $1: <$2>');
    
    return formatted;
}

// Helper function to remove DBpedia prefixes for display purposes
function removeDbpediaPrefixesForDisplay(queryText) {
    if (!queryText || typeof queryText !== 'string') {
        return queryText;
    }
    
    // Define the prefixes to remove
    const prefixesToRemove = [
        'PREFIX dct: <http://purl.org/dc/terms/>',
        'PREFIX dbp: <http://dbpedia.org/property/>',
        'PREFIX dbo: <http://dbpedia.org/ontology/>',
        'PREFIX dbr: <http://dbpedia.org/resource/>',
        'PREFIX dbc: <http://dbpedia.org/resource/Category:>'
    ];
    
    let cleanedQuery = queryText;
    
    // Remove each prefix line
    prefixesToRemove.forEach(prefix => {
        cleanedQuery = cleanedQuery.replace(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\n?`, 'gm'), '');
    });
    
    // Remove any extra empty lines at the beginning
    cleanedQuery = cleanedQuery.replace(/^\s*\n+/, '');
    
    return cleanedQuery;
}

function SparqlQueryApp() {
    const [query, setQuery] = useState("");
    const [graphIri, setGraphIri] = useState(TRIPLESTORE_URL);
    const [qppModel, setQppModel] = useState("Dot Product Sim");
    const [LLM, setLLM] = useState("llama3:8b"); // Default to llama3:8b instead of GPT4o
    const [evaluationResult, setEvaluationResult] = useState(null);
    const [alternativeQueries, setAlternativeQueries] = useState([]);
    const [fastQueries, setFastQueries] = useState([]); // Queries predicted as 0 or 1
    const [slowQueries, setSlowQueries] = useState([]); // Queries predicted as 2
    const [expectedRuntime, setExpectedRuntime] = useState("");
    const [loading, setLoading] = useState(false); // Add loading state
    const [elapsedTime, setElapsedTime] = useState(0); // Single elapsed time state
    const [queryResults, setQueryResults] = useState(null);
    const [llmOptions, setLlmOptions] = useState(["phi3:mini", "llama2", "qwen3:8b"]); // default fallback
    const elapsedTimerRef = useRef(null); // Single timer for elapsed time
    const queryStartTimeRef = useRef(null); // Store query start time
    const runningQueryRef = useRef(0); // Track the current query execution
    const evaluationResultRef = useRef(null); // Track current evaluation result
    // New state for tabs
    const [tabValue, setTabValue] = useState(0);
    const [topTrainingQueries, setTopTrainingQueries] = useState([]);
    const [usedPrompt, setUsedPrompt] = useState("");
    const [numAlternativeQueries, setNumAlternativeQueries] = useState(3); // New state for X parameter
    const [templateFunction, setTemplateFunction] = useState("build_sparql_optimization_prompt01"); // New state for template function
    const [isStreaming, setIsStreaming] = useState(false); // Track streaming state

    const handleQueryChange = (e) => setQuery(e.target.value);
    const handleGraphIriChange = (e) => setGraphIri(e.target.value);
    const handleQppModelChange = (e) => setQppModel(e.target.value);
    const handleLLMModelChange = (e) => setLLM(e.target.value);
    const handleNumAlternativeQueriesChange = (e) => setNumAlternativeQueries(parseInt(e.target.value) || 3);
    const handleTemplateFunctionChange = (e) => setTemplateFunction(e.target.value);

    // Helper function to update evaluation result state and ref
    const updateEvaluationResult = (result) => {
        setEvaluationResult(result);
        evaluationResultRef.current = result;
    };

    const handleSelectQuery = (newQuery) => {
        setQuery(newQuery);
        updateEvaluationResult(null);
        setAlternativeQueries([]);
        setFastQueries([]);
        setSlowQueries([]);
        setExpectedRuntime("");
    };

    const handleStreamingAlternatives = async (query, LLM, qppModel, numAlternativeQueries, templateFunction) => {
        setIsStreaming(true);
        try {
            const response = await fetch('http://localhost:5000/api/alternative_queries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    query,
                    LLM,
                    similarity_function: qppModel,
                    X: numAlternativeQueries,
                    template_function: templateFunction
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep incomplete line in buffer

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            
                            switch (data.type) {
                                case 'initial':
                                    setTopTrainingQueries(data.top_queries || []);
                                    setUsedPrompt(data.prompt || "");
                                    console.log(`Streaming started. Prompt length: ${data.prompt ? data.prompt.length : 0}`);
                                    break;
                                    
                                case 'query_object':
                                    // Add new query object to the list and categorize by prediction
                                    setAlternativeQueries(prev => {
                                        const newList = [...prev, data.object];
                                        console.log(`Received query ${newList.length}: ${data.object.explanation?.substring(0, 50)}... (prediction: ${data.object.runtime_prediction})`);
                                        return newList;
                                    });
                                    
                                    // Categorize the query based on runtime prediction
                                    const prediction = data.object.runtime_prediction;
                                    if (prediction === 0 || prediction === 1 || prediction === null || prediction === undefined) {
                                        setFastQueries(prev => [...prev, data.object]);
                                    } else if (prediction === 2) {
                                        setSlowQueries(prev => [...prev, data.object]);
                                    }
                                    break;
                                    
                                case 'complete':
                                    console.log(`Streaming complete. Total objects: ${data.total_objects}`);
                                    break;
                                    
                                case 'error':
                                    console.error('Streaming error:', data.error);
                                    break;
                            }
                        } catch (e) {
                            console.error('Error parsing streaming data:', e);
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error in streaming alternatives:', error);
        } finally {
            setIsStreaming(false);
        }
    };

    const executeQuery = async () => {
        updateEvaluationResult(null);
        setLoading(true);
        setAlternativeQueries([]);
        setFastQueries([]);
        setSlowQueries([]);
        setExpectedRuntime("");
        setElapsedTime(0);
        setQueryResults(null);
        setTopTrainingQueries([]);
        setUsedPrompt("");
        runningQueryRef.current += 1; // Increment for each new query
        const thisQueryId = runningQueryRef.current;

        // 1. Start streaming alternatives immediately (do not wait for prediction)
        const alternativesPromise = handleStreamingAlternatives(query, LLM, qppModel, numAlternativeQueries, templateFunction);

        // 2. Fetch runtime prediction as soon as possible
        try {
            const predRes = await fetch('http://localhost:5000/api/runtime_prediction', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query })
            });
            const predData = await predRes.json();
            let interval = predData.prediction;
            if (typeof interval === 'object' && interval !== null && 'prediction' in interval) {
                interval = interval.prediction;
            }
            // 0 or 1 = fast, 2 = slow
            if (interval === 2) {
                setExpectedRuntime("slow");
                updateEvaluationResult("slow");
                setLoading(false);
            } else {
                setExpectedRuntime("fast");
                updateEvaluationResult("fast");
                
                // Start elapsed time timer when query execution begins
                queryStartTimeRef.current = Date.now();
                elapsedTimerRef.current = setInterval(() => {
                    if (runningQueryRef.current === thisQueryId && queryStartTimeRef.current) {
                        const elapsed = Math.floor((Date.now() - queryStartTimeRef.current) / 1000);
                        setElapsedTime(elapsed);
                    }
                }, 1000);
                
                // Set up a timer to check if fast query is taking too long
                const slowButFastTimer = setTimeout(() => {
                    if (runningQueryRef.current === thisQueryId) {
                        updateEvaluationResult("slowButFast");
                        setLoading(false); // Hide loading box when slowButFast is triggered
                        setTabValue(0); // Show the alternative query formulations tab
                    }
                }, SLOW_BUT_FAST_TIMEOUT_SECONDS * 1000);
                
                const res = await evaluateSparqlQuery(graphIri, query);
                
                // Stop elapsed time timer when query results are returned
                clearInterval(elapsedTimerRef.current);
                elapsedTimerRef.current = null;
                
                // Clear the slowButFast timer since query completed
                clearTimeout(slowButFastTimer);
                
                if (runningQueryRef.current === thisQueryId) {
                    setLoading(false);
                    setQueryResults(res);
                    // Keep the evaluation result as slowButFast if it was already set
                    if (evaluationResultRef.current !== "slowButFast") {
                        updateEvaluationResult("fast");
                    }
                    setTabValue(3);
                }
            }
        } catch (err) {
            setLoading(false);
            updateEvaluationResult("error");
            clearInterval(elapsedTimerRef.current);
            elapsedTimerRef.current = null;
        }
    };
    

    const resetQuery = () => {
        setQuery("");
        updateEvaluationResult(null);
        setAlternativeQueries([]);
        setFastQueries([]);
        setSlowQueries([]);
        setQppModel("");
        setExpectedRuntime("");
        setElapsedTime(0);
        setLoading(false);
        setIsStreaming(false);
        // Clear timer
        clearInterval(elapsedTimerRef.current);
        elapsedTimerRef.current = null;
        // Reset time reference
        queryStartTimeRef.current = null;
    };

    // Cleanup timer on unmount
    useEffect(() => {
        return () => {
            clearInterval(elapsedTimerRef.current);
        };
    }, []);

    // Fetch available LLMs on mount
    useEffect(() => {
        fetch('http://localhost:5000/api/available_llms')
            .then(res => res.json())
            .then(data => {
                if (data.models && Array.isArray(data.models) && data.models.length > 0) {
                    setLlmOptions(data.models);
                    // Set the first available model as default if current LLM is not in the list
                    if (!data.models.includes(LLM)) {
                        setLLM(data.models[0]);
                    }
                }
            })
            .catch(() => {});
    }, []);

    return (
        <div className="sparql-editor">
            <h1>Smart SPARQL Advisor</h1>
            <div>
                <form>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                                {llmOptions.map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Max Number of Alternative Queries
                            <input 
                                type="number" 
                                value={numAlternativeQueries} 
                                onChange={handleNumAlternativeQueriesChange} 
                                min="1" 
                                max="10" 
                                style={{ maxWidth: '100px' }} 
                            />
                        </label>
                        <label>
                            Template Function
                            <select value={templateFunction} onChange={handleTemplateFunctionChange}>
                                <option value="build_sparql_optimization_prompt01">build_sparql_optimization_prompt01 (Default)</option>
                                <option value="template08">template08</option>
                                <option value="build_sparql_optimization_prompt">build_sparql_optimization_prompt</option>
                                <option value="template02">template02</option>
                                <option value="template03">template03</option>
                                <option value="template03_without_explanations">template03_without_explanations</option>
                                <option value="template04_runtime_efficient">template04_runtime_efficient</option>
                                <option value="template05_runtime_efficient">template05_runtime_efficient</option>
                                <option value="template06_cpu_efficient">template06_cpu_efficient</option>
                                <option value="template07">template07</option>
                            </select>
                        </label>
                        <label>
                            Query Text
                            <textarea value={query} onChange={handleQueryChange} placeholder="Insert SPARQL query" style={{ maxWidth: '975px' }} />
                        </label>
                        <div className="buttons">
                            <button className="execute-btn" type="button" onClick={executeQuery}>Evaluate Query</button>
                            {evaluationResult === "slow" && (
                                <button className="evaluate-anyway-btn" type="button" onClick={() => updateEvaluationResult("fast")}>Evaluate Anyway</button>
                            )}
                            <button className="reset-btn" type="button" onClick={resetQuery}>Reset</button>
                        </div>
                    </div>
                </form>
            </div>
            {expectedRuntime && (
                <div style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 8, backgroundColor: expectedRuntime === 'slow' ? '#fff3cd' : '#d4edda' }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: expectedRuntime === 'slow' ? '#856404' : '#155724' }}>
                        {expectedRuntime === 'slow' 
                            ? `⚠️ Your query is expected to run for ${intervalMapper[expectedRuntime]}. Revising the query is recommended!`
                            : `Your query was predicted to execute within ${intervalMapper[expectedRuntime]}.`
                        }
                    </p>
                </div>
            )}
            {/* Show slow but fast warning when query is taking longer than expected */}
            {evaluationResult === "slowButFast" && expectedRuntime === "fast" && (
                <div style={{ marginTop: 8, padding: 12, border: '1px solid #ff9800', borderRadius: 8, backgroundColor: '#fff3e0' }}>
                    <p style={{ margin: 0, fontWeight: 'bold', color: '#e65100' }}>
                        ⏱️ Query is taking longer than expected ({elapsedTime}s elapsed). You may consider revising the query.
                    </p>
                </div>
            )}
            {loading && <LoadingComponent runtime={elapsedTime} />}
            {(evaluationResult === "fast" || evaluationResult === "slow" || evaluationResult === "slowButFast") && (evaluationResult === "slowButFast" || !loading) && (
                <div style={{ marginTop: 32 }}>
                    <div style={{ borderBottom: '1px solid #ccc', marginBottom: 16 }}>
                        <div style={{ display: 'flex', gap: 4 }}>
                            <button 
                                onClick={() => setTabValue(0)}
                                style={{ 
                                    padding: '8px 16px', 
                                    border: 'none', 
                                    borderBottom: tabValue === 0 ? '2px solid #1976d2' : 'none',
                                    background: tabValue === 0 ? '#f5f5f5' : 'transparent',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                    fontWeight: tabValue === 0 ? 600 : 400
                                }}
                            >
                                Recommended Queries
                            </button>
                            <button 
                                onClick={() => setTabValue(1)}
                                style={{ 
                                    padding: '8px 16px', 
                                    border: 'none', 
                                    borderBottom: tabValue === 1 ? '2px solid #1976d2' : 'none',
                                    background: tabValue === 1 ? '#f5f5f5' : 'transparent',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                    fontWeight: tabValue === 1 ? 600 : 400
                                }}
                            >
                                Top Training Queries
                            </button>
                            <button 
                                onClick={() => setTabValue(2)}
                                style={{ 
                                    padding: '8px 16px', 
                                    border: 'none', 
                                    borderBottom: tabValue === 2 ? '2px solid #1976d2' : 'none',
                                    background: tabValue === 2 ? '#f5f5f5' : 'transparent',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                    fontWeight: tabValue === 2 ? 600 : 400
                                }}
                            >
                                Used Prompt
                            </button>
                            <button 
                                onClick={() => setTabValue(3)}
                                style={{ 
                                    padding: '8px 16px', 
                                    border: 'none', 
                                    borderBottom: tabValue === 3 ? '2px solid #1976d2' : 'none',
                                    background: tabValue === 3 ? '#f5f5f5' : 'transparent',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                    fontWeight: tabValue === 3 ? 600 : 400
                                }}
                            >
                                Query Results
                            </button>
                        </div>
                    </div>
                    {tabValue === 0 && (
                        <div>
                            {(fastQueries.length > 0 || slowQueries.length > 0) && (
                                <div className="recommended-query">
                                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                                        <h3 style={{ margin: 0, marginRight: '12px' }}>
                                            Recommended Query Formulations: ({alternativeQueries.length}/{numAlternativeQueries})
                                        </h3>
                                        {isStreaming && (
                                            <div style={{ display: 'flex', alignItems: 'center', color: '#666', fontSize: '14px' }}>
                                                <div style={{ 
                                                    width: '12px', 
                                                    height: '12px', 
                                                    borderRadius: '50%', 
                                                    backgroundColor: '#4CAF50', 
                                                    marginRight: '6px',
                                                    animation: 'pulse 1.5s infinite'
                                                }}></div>
                                                Generating more queries...
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Fast Queries Section */}
                                    {fastQueries.length > 0 && (
                                        <div style={{ marginBottom: '24px' }}>
                                            <div className="query-category-header fast">
                                                ⚡ Fast Queries (Predicted: 0-50.83 secs) - {fastQueries.length} queries
                                            </div>
                                            <div className="alternative-queries-grid">
                                                {fastQueries.map((query, index) => (
                                                    <button key={`fast-${index}`} className="alternative-query-btn prediction-fast" onClick={() => handleSelectQuery(query.query_text)} title={query.explanation}>
                                                        <div>
                                                            <div className="prediction-indicator">
                                                                Prediction: {
                                                                    query.runtime_prediction === 0 ? '0 (Fast)' : 
                                                                    query.runtime_prediction === 1 ? '1 (Medium-Fast)' : 
                                                                    'N/A (Fast)'
                                                                }
                                                            </div>
                                                            <pre>{formatSparqlQuery(removeDbpediaPrefixesForDisplay(query.query_text))}</pre>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* Slow Queries Section */}
                                    {slowQueries.length > 0 && (
                                        <div>
                                            <div className="query-category-header slow">
                                                ⚠️ Slow Queries (Predicted: 50.83-120 secs) - {slowQueries.length} queries
                                            </div>
                                            <div className="alternative-queries-grid">
                                                {slowQueries.map((query, index) => (
                                                    <button key={`slow-${index}`} className="alternative-query-btn prediction-slow" onClick={() => handleSelectQuery(query.query_text)} title={query.explanation}>
                                                        <div>
                                                            <div className="prediction-indicator">
                                                                Prediction: 2 (Slow)
                                                            </div>
                                                            <pre>{formatSparqlQuery(removeDbpediaPrefixesForDisplay(query.query_text))}</pre>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                            {isStreaming && alternativeQueries.length === 0 && (
                                <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                                    <div style={{ 
                                        width: '24px', 
                                        height: '24px', 
                                        borderRadius: '50%', 
                                        backgroundColor: '#4CAF50', 
                                        margin: '0 auto 12px',
                                        animation: 'pulse 1.5s infinite'
                                    }}></div>
                                    Generating alternative queries...
                                </div>
                            )}
                            {(evaluationResult === "slow") && (
                                <SlowQueryResponse
                                    expectedRuntime={intervalMapper[expectedRuntime]}
                                    alternativeQueries={[]} // Pass empty array to avoid duplication
                                    onSelectQuery={handleSelectQuery}
                                />
                            )}
                        </div>
                    )}
                    {tabValue === 1 && (
                        <div style={{ padding: 24 }}>
                            <h3>Top Training Queries</h3>
                            <ol style={{ fontSize: 15, background: '#f7f9fa', borderRadius: 8, padding: 16 }}>
                                {topTrainingQueries && topTrainingQueries.length > 0 ? (
                                    topTrainingQueries.map((q, i) => (
                                        <li key={i} style={{ marginBottom: 12 }}>
                                            <pre style={{ background: '#f4f4f4', padding: 10, borderRadius: 6, fontSize: 14, whiteSpace: 'pre-wrap' }}>{typeof q === 'string' ? q : (q.query_text || q.query || JSON.stringify(q))}</pre>
                                        </li>
                                    ))
                                ) : (
                                    <li style={{ color: '#888' }}>No top training queries found.</li>
                                )}
                            </ol>
                        </div>
                    )}
                    {tabValue === 2 && (
                        <div style={{ padding: 24 }}>
                            <h3>Used Prompt</h3>
                            <pre style={{ background: '#f4f4f4', padding: 16, borderRadius: 8, fontSize: 15, whiteSpace: 'pre-wrap' }}>{usedPrompt || 'No prompt available.'}</pre>
                        </div>
                    )}
                    {tabValue === 3 && (
                        <div style={{ padding: 24 }}>
                            {queryResults ? (
                                <FastQueryResponse
                                    expectedRuntime={intervalMapper[expectedRuntime]}
                                    actualRT={elapsedTime}
                                    rs={queryResults}
                                />
                            ) : (
                                <div style={{ color: '#888' }}>No query results available.</div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default SparqlQueryApp;
