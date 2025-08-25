import React, { useState, useEffect } from "react";

function LLMPromptTab() {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [model, setModel] = useState("qwen3:8b");
  const [system, setSystem] = useState("Output ONLY a JSON list of object with 'query_text' being a valid SPARQL 1.1 query and 'explanation' being a human-readable explanation of the query. No explanations.");
  const [options, setOptions] = useState({
    temperature: 0.15,
    top_p: 0.9,
    repeat_penalty: 1.07,
    num_ctx: 8192,
    num_predict: 512,
    num_thread: 8,
    gpu_layers: 999
  });
  const [elapsed, setElapsed] = useState(null);
  const [altQueryInput, setAltQueryInput] = useState("");
  const [altResult, setAltResult] = useState(null);
  const [altLoading, setAltLoading] = useState(false);
  const [altError, setAltError] = useState(null);
  const [showTraining, setShowTraining] = useState(false);
  const [templateFunction, setTemplateFunction] = useState("template08");
  const [numQueries, setNumQueries] = useState(3);
  const [enableStreaming, setEnableStreaming] = useState(false);
  const [streamingResponse, setStreamingResponse] = useState("");
  const [isStreamingActive, setIsStreamingActive] = useState(false);
  const [templateFunctions, setTemplateFunctions] = useState([]);
  const [templateFunctionsLoading, setTemplateFunctionsLoading] = useState(false);

  // Fetch available template functions on component mount
  useEffect(() => {
    const fetchTemplateFunctions = async () => {
      setTemplateFunctionsLoading(true);
      try {
        const res = await fetch("http://localhost:5000/api/available_template_functions");
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        const data = await res.json();
        setTemplateFunctions(data.template_functions || []);
      } catch (err) {
        console.error("Failed to fetch template functions:", err);
        // Fallback to hardcoded list if endpoint fails
        setTemplateFunctions([
          { name: "template08", description: "template08 (Default)" },
          { name: "build_sparql_optimization_prompt", description: "build_sparql_optimization_prompt" },
          { name: "template02", description: "template02" },
          { name: "template03", description: "template03" },
          { name: "template03_without_explanations", description: "template03_without_explanations" },
          { name: "template04_runtime_efficient", description: "template04_runtime_efficient" },
          { name: "template05_runtime_efficient", description: "template05_runtime_efficient" },
          { name: "template06_cpu_efficient", description: "template06_cpu_efficient" },
          { name: "template07", description: "template07" }
        ]);
      } finally {
        setTemplateFunctionsLoading(false);
      }
    };

    fetchTemplateFunctions();
  }, []);

  const handleOptionsChange = (e) => {
    const { name, value } = e.target;
    setOptions((prev) => ({ ...prev, [name]: isNaN(Number(value)) ? value : Number(value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse("");
    setStreamingResponse("");
    setElapsed(null);
    setIsStreamingActive(enableStreaming);
    const start = performance.now();
    
    try {
      if (enableStreaming) {
        // Handle streaming response
        const res = await fetch("http://localhost:5000/api/llm_prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, model, system, options, stream: true }),
        });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedResponse = '';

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
                  case 'chunk':
                    accumulatedResponse += data.text;
                    setStreamingResponse(accumulatedResponse);
                    if (data.done) {
                      const end = performance.now();
                      setElapsed(((end - start) / 1000).toFixed(2));
                      setResponse(accumulatedResponse);
                      setIsStreamingActive(false);
                    }
                    break;
                    
                  case 'error':
                    setError(data.error);
                    setIsStreamingActive(false);
                    break;
                }
              } catch (e) {
                console.error('Error parsing streaming data:', e);
              }
            }
          }
        }
      } else {
        // Handle non-streaming response (original behavior)
        const res = await fetch("http://localhost:5000/api/llm_prompt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, model, system, options, stream: false }),
        });
        const data = await res.json();
        const end = performance.now();
        setElapsed(((end - start) / 1000).toFixed(2));
        if (data.result) {
          setResponse(data.result);
        } else if (data.error) {
          setError(data.error);
        } else {
          setError("Unknown error");
        }
      }
    } catch (err) {
      setError(err.message);
      setIsStreamingActive(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAltSubmit = async (e) => {
    e.preventDefault();
    setAltLoading(true);
    setAltError(null);
    setAltResult(null);
    try {
      const res = await fetch("http://localhost:5000/api/alternative_queries_prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: altQueryInput, 
          include_training: showTraining,
          template_function: templateFunction,
          n: numQueries
        }),
      });
      const data = await res.json();
      setAltResult(data);
    } catch (err) {
      setAltError(err.message);
    } finally {
      setAltLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 20 }}>
      <h2>Prompt LLM</h2>
      <form onSubmit={handleSubmit}>
        <label>
          Model:
          <input
            type="text"
            value={model}
            onChange={e => setModel(e.target.value)}
            style={{ width: "100%", marginBottom: 10 }}
          />
        </label>
        <label>
          System Prompt:
          <textarea
            value={system}
            onChange={e => setSystem(e.target.value)}
            rows={2}
            style={{ width: "100%", marginBottom: 10 }}
          />
        </label>
        <fieldset style={{ marginBottom: 10 }}>
          <legend>Options</legend>
          {Object.keys(options).map((key) => (
            <div key={key} style={{ marginBottom: 5 }}>
              <label>
                {key}: 
                <input
                  type="text"
                  name={key}
                  value={options[key]}
                  onChange={handleOptionsChange}
                  style={{ marginLeft: 5, width: 100 }}
                />
              </label>
            </div>
          ))}
        </fieldset>
        <label>
          Prompt:
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            rows={6}
            style={{ width: "100%", marginBottom: 10 }}
            placeholder="Enter your prompt for the LLM here..."
          />
        </label>
        <label style={{ display: 'block', marginBottom: 10 }}>
          <input
            type="checkbox"
            checked={enableStreaming}
            onChange={e => setEnableStreaming(e.target.checked)}
            style={{ marginRight: 5 }}
          />
          Enable streaming response
        </label>
        <button type="submit" disabled={loading || !prompt.trim()}>
          {loading ? "Sending..." : "Send Prompt"}
        </button>
      </form>
      {error && <div style={{ color: "red", marginTop: 10 }}>{error}</div>}
      {isStreamingActive && (
        <div style={{ marginTop: 20 }}>
          <h4>Streaming Response:</h4>
          <div style={{ 
            background: "#f4f4f4", 
            padding: 10, 
            border: "1px solid #ddd",
            borderRadius: 4,
            minHeight: 100,
            position: 'relative'
          }}>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{streamingResponse}</pre>
            <div style={{ 
              display: 'inline-block',
              width: '8px',
              height: '16px',
              backgroundColor: '#333',
              animation: 'blink 1s infinite',
              marginLeft: '2px'
            }} />
          </div>
        </div>
      )}
      {response && !isStreamingActive && (
        <div style={{ marginTop: 20 }}>
          <h4>LLM Response:</h4>
          <pre style={{ background: "#f4f4f4", padding: 10 }}>{response}</pre>
        </div>
      )}
      {elapsed && (
        <div style={{ marginTop: 10, color: '#555' }}>
          <b>Response time:</b> {elapsed} seconds
        </div>
      )}
      <hr style={{ margin: '40px 0' }} />
      <h3>Get Alternative Queries & Prompt</h3>
      <form onSubmit={handleAltSubmit} style={{ marginBottom: 10 }}>
        <textarea
          value={altQueryInput}
          onChange={e => setAltQueryInput(e.target.value)}
          rows={4}
          style={{ width: "100%", marginBottom: 10 }}
          placeholder="Enter a query to get alternatives and prompt..."
        />
        <label style={{ display: 'block', marginBottom: 10 }}>
          <input
            type="checkbox"
            checked={showTraining}
            onChange={e => setShowTraining(e.target.checked)}
            style={{ marginRight: 5 }}
          />
          Show training query indices
        </label>
        <label style={{ display: 'block', marginBottom: 10 }}>
          Template Function:
          <select 
            value={templateFunction} 
            onChange={e => setTemplateFunction(e.target.value)}
            style={{ marginLeft: 10, minWidth: 200 }}
            disabled={templateFunctionsLoading}
          >
            {templateFunctionsLoading ? (
              <option value="">Loading...</option>
            ) : (
              templateFunctions.map(func => (
                <option key={func.name} value={func.name}>
                  {func.name} {func.name === 'template08' ? '(Default)' : ''} - {func.description}
                </option>
              ))
            )}
          </select>
        </label>
        <label style={{ display: 'block', marginBottom: 10 }}>
          Number of Queries:
          <input
            type="number"
            value={numQueries}
            onChange={e => setNumQueries(parseInt(e.target.value) || 3)}
            min="1"
            max="10"
            style={{ marginLeft: 10, width: 60 }}
          />
        </label>
        <button type="submit" disabled={altLoading || !altQueryInput.trim()}>
          {altLoading ? "Loading..." : "Get Alternatives & Prompt"}
        </button>
      </form>
      {altError && <div style={{ color: "red", marginTop: 10 }}>{altError}</div>}
      {altResult && (
        <div style={{ marginTop: 10 }}>
          <b>Template Function Used:</b> {altResult.template_function || 'default'}
          <br /><br />
          <b>Alternatives:</b>
          <ul>
            {altResult.alternatives && altResult.alternatives.map((alt, i) => (
              <li key={i}><pre style={{ whiteSpace: 'pre-wrap' }}>{alt}</pre></li>
            ))}
          </ul>
          <b>Generated Prompt:</b>
          <pre style={{ background: "#f4f4f4", padding: 10, whiteSpace: 'pre-wrap' }}>{altResult.prompt}</pre>
        </div>
      )}
      {altResult && altResult.training_queries && (
        <div style={{ marginTop: 10 }}>
          <b>Training Query Indices:</b>
          <pre style={{ background: '#f4f4f4', padding: 10 }}>{JSON.stringify(altResult.training_queries, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

export default LLMPromptTab;
