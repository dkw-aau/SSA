import React, { useState } from "react";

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

  const handleOptionsChange = (e) => {
    const { name, value } = e.target;
    setOptions((prev) => ({ ...prev, [name]: isNaN(Number(value)) ? value : Number(value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse("");
    setElapsed(null);
    const start = performance.now();
    try {
      const res = await fetch("http://localhost:5000/api/llm_prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, model, system, options }),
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
    } catch (err) {
      setError(err.message);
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
        body: JSON.stringify({ query: altQueryInput, include_training: showTraining }),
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
        <button type="submit" disabled={loading || !prompt.trim()}>
          {loading ? "Sending..." : "Send Prompt"}
        </button>
      </form>
      {error && <div style={{ color: "red", marginTop: 10 }}>{error}</div>}
      {response && (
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
        <button type="submit" disabled={altLoading || !altQueryInput.trim()}>
          {altLoading ? "Loading..." : "Get Alternatives & Prompt"}
        </button>
      </form>
      {altError && <div style={{ color: "red", marginTop: 10 }}>{altError}</div>}
      {altResult && (
        <div style={{ marginTop: 10 }}>
          <b>Alternatives:</b>
          <ul>
            {altResult.alternatives && altResult.alternatives.map((alt, i) => (
              <li key={i}><pre style={{ whiteSpace: 'pre-wrap' }}>{alt}</pre></li>
            ))}
          </ul>
          <b>Prompt:</b>
          <pre style={{ background: "#f4f4f4", padding: 10 }}>{altResult.prompt}</pre>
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
