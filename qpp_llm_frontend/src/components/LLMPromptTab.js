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
    </div>
  );
}

export default LLMPromptTab;
