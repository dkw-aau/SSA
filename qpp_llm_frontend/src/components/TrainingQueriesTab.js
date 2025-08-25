
import React, { useEffect, useState } from "react";

function TrainingQueriesTab() {
  const [showFunction, setShowFunction] = useState(false);
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [selectedRepQuery, setSelectedRepQuery] = useState(null);
  const [inputQuery, setInputQuery] = useState("");
  const [functionCode, setFunctionCode] = useState("");
  const [filtering, setFiltering] = useState(false);
  const [hasFiltered, setHasFiltered] = useState(false);
  const [numRepresentative, setNumRepresentative] = useState(3);
  const [representativeQueries, setRepresentativeQueries] = useState([]);
  const [repLoading, setRepLoading] = useState(false);
  const [repError, setRepError] = useState(null);

  // Helper to get API URL
  const getApiUrl = () =>
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:5000/api/training_queries"
      : "/api/training_queries";

  // Do not load queries on mount; only after filtering

  // Handle filter button
  const handleFilter = () => {
    setFiltering(true);
    setSelectedQuery(null);
    setQueries([]); // Clear previous results immediately
    setRepresentativeQueries([]); // Clear previous representatives
    setHasFiltered(true);
    fetch(getApiUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: inputQuery,
        function_code: functionCode && functionCode.trim() !== "" ? functionCode : null
      })
    })
      .then((res) => res.json())
      .then((data) => {
        setQueries(data.training_queries || []);
        setFiltering(false);
      })
      .catch((err) => {
        setError("Failed to filter training queries");
        setFiltering(false);
      });
  };

  const handleGetRepresentatives = () => {
    setRepLoading(true);
    setRepError(null);
    setRepresentativeQueries([]);
    fetch(
      "http://localhost:5000/api/representative_training_queries",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input_query: inputQuery,
          training_queries: queries,
          num_representative: numRepresentative
        })
      }
    )
      .then((res) => res.json())
      .then((data) => {
        setRepresentativeQueries(data.representative_queries || []);
        setRepLoading(false);
      })
      .catch((err) => {
        setRepError("Failed to get representative queries");
        setRepLoading(false);
      });
  };

  return (
    <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      <h2 style={{ textAlign: "center", marginBottom: 30 }}>Training Queries & Embeddings</h2>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 24, gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <textarea
            value={inputQuery}
            onChange={e => setInputQuery(e.target.value)}
            placeholder="Enter a SPARQL query to filter training queries..."
            rows={4}
            style={{ width: 500, fontSize: 15, padding: 10, borderRadius: 6, border: "1px solid #bbb", marginBottom: 8 }}
          />
          <button
            onClick={handleFilter}
            disabled={filtering || !inputQuery.trim()}
            style={{ padding: "12px 24px", fontSize: 16, borderRadius: 6, background: "#1976d2", color: "white", border: "none", cursor: filtering ? "not-allowed" : "pointer" }}
          >
            {filtering ? "Filtering..." : "Filter"}
          </button>
          <button
            style={{ marginTop: 10, alignSelf: 'flex-end', background: '#f5f5f5', border: '1px solid #bbb', borderRadius: 4, padding: '6px 16px', fontSize: 14, cursor: 'pointer', color: '#1976d2', fontWeight: 600 }}
            onClick={() => setShowFunction(v => !v)}
          >
            {showFunction ? 'Hide Python Filtering Function' : 'Show Python Filtering Function'}
          </button>
        </div>
        {showFunction && (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <label htmlFor="function-code" style={{ fontWeight: 600, marginBottom: 6 }}>Python Filtering Function <span style={{ fontWeight: 400, color: '#888' }}>(optional)</span></label>
            <textarea
              id="function-code"
              value={functionCode}
              onChange={e => setFunctionCode(e.target.value)}
              rows={8}
              style={{ width: 500, fontFamily: "monospace", fontSize: 14, padding: 10, borderRadius: 6, border: "1px solid #bbb" }}
              placeholder={`def filter_training_queries(input_query, training_queries):\n    # input_query: str, training_queries: list of dicts\n    return training_queries`}
            />
            <button
              style={{ marginTop: 6, alignSelf: 'flex-end', background: '#eee', border: 'none', borderRadius: 4, padding: '4px 10px', fontSize: 13, cursor: 'pointer', color: '#444' }}
              onClick={() => setFunctionCode("")}
              disabled={functionCode.trim() === ""}
            >
              Clear
            </button>
          </div>
        )}
      </div>
      {loading && <div>Loading...</div>}
      {error && <div style={{ color: "red" }}>{error}</div>}
      {hasFiltered && !loading && !error && (
        <div style={{ display: "flex", gap: 32, minHeight: 400 }}>
          {/* Filtered Training Queries List and Details */}
          <div style={{ flex: 1, maxHeight: 500, minWidth: 350, overflowY: "auto", background: "#fafbfc", borderRadius: 8, boxShadow: "0 2px 8px #eee", padding: 16, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h4 style={{ margin: 0 }}>Filtered Training Queries</h4>
              <span style={{ color: "#1976d2", fontWeight: 600, fontSize: 15 }}>{queries.length} found</span>
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, flex: 1 }}>
              {filtering ? (
                <li style={{ color: "#1976d2", fontWeight: 500, fontSize: 16, textAlign: 'center', padding: '30px 0' }}>Filtering queries...</li>
              ) : (
                queries.length === 0 ? (
                  <li style={{ color: "#888" }}>No queries found.</li>
                ) : (
                  queries.map((q) => (
                    <li key={q.id} style={{ marginBottom: 10 }}>
                      <button onClick={() => setSelectedQuery(q)} style={{ width: "100%", textAlign: "left", background: selectedQuery && selectedQuery.id === q.id ? "#e3f2fd" : "white", border: "1px solid #ddd", borderRadius: 4, padding: 8, cursor: "pointer" }}>
                        <b>ID:</b> {q.id} <br />
                        <b>Query:</b> {q.query.slice(0, 80)}{q.query.length > 80 ? "..." : ""}
                      </button>
                    </li>
                  ))
                )
              )}
            </ul>
            <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 12 }}>
              <label htmlFor="num-representative" style={{ fontWeight: 500 }}>Number of representatives:</label>
              <input
                id="num-representative"
                type="number"
                min={1}
                max={Math.max(1, queries.length)}
                value={numRepresentative}
                onChange={e => setNumRepresentative(Math.max(1, Math.min(queries.length || 1, Number(e.target.value))))}
                style={{ width: 60, fontSize: 15, padding: 4, borderRadius: 4, border: "1px solid #bbb" }}
                disabled={queries.length === 0}
              />
              <button
                onClick={handleGetRepresentatives}
                disabled={repLoading || queries.length === 0}
                style={{ padding: "8px 18px", fontSize: 15, borderRadius: 6, background: "#388e3c", color: "white", border: "none", cursor: repLoading || queries.length === 0 ? "not-allowed" : "pointer" }}
              >
                {repLoading ? "Finding..." : "Find Representatives"}
              </button>
            </div>
            {repError && <div style={{ color: "red", marginTop: 10 }}>{repError}</div>}
          </div>
          {/* Representative Queries List and Details */}
          <div style={{ flex: 1, maxHeight: 500, minWidth: 350, overflowY: "auto", background: "#e8f5e9", borderRadius: 8, boxShadow: "0 2px 8px #eee", padding: 16, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h4 style={{ margin: 0, color: "#388e3c" }}>Representative Queries</h4>
              <span style={{ color: "#388e3c", fontWeight: 600, fontSize: 15 }}>{representativeQueries.length} found</span>
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, flex: 1 }}>
              {repLoading ? (
                <li style={{ color: "#388e3c", fontWeight: 500, fontSize: 16, textAlign: 'center', padding: '30px 0' }}>Finding representatives...</li>
              ) : (
                representativeQueries.length === 0 ? (
                  <li style={{ color: "#888" }}>No representatives found.</li>
                ) : (
                  representativeQueries.map((q, i) => (
                    <li key={q.id} style={{ marginBottom: 10 }}>
                      <button onClick={() => setSelectedRepQuery(q)} style={{ width: "100%", textAlign: "left", background: selectedRepQuery && selectedRepQuery.id === q.id ? "#c8e6c9" : "white", border: "1px solid #b2dfdb", borderRadius: 4, padding: 8, cursor: "pointer" }}>
                        <b>#{i + 1} ID:</b> {q.id} <br />
                        <b>Query:</b> {q.query.slice(0, 80)}{q.query.length > 80 ? "..." : ""}
                      </button>
                    </li>
                  ))
                )
              )}
            </ul>
          </div>
          {/* Query Details Blocks */}
          <div style={{ flex: 2, minWidth: 400, background: "#f7f9fa", borderRadius: 8, boxShadow: "0 2px 8px #eee", padding: 24, minHeight: 300, display: "flex", flexDirection: "column", justifyContent: "flex-start" }}>
            {selectedQuery ? (
              <div>
                <h3 style={{ marginTop: 0 }}>Query Details</h3>
                <div style={{ marginBottom: 10 }}><b>ID:</b> {selectedQuery.id}</div>
                <pre style={{ background: "#f4f4f4", padding: 14, borderRadius: 6, fontSize: 15 }}>{selectedQuery.query}</pre>
              </div>
            ) : (
              <div style={{ color: "#888", fontStyle: "italic" }}>Select a query to view details.</div>
            )}
            <hr style={{ margin: '32px 0 16px 0', border: 0, borderTop: '1px solid #ddd' }} />
            {selectedRepQuery ? (
              <div>
                <h3 style={{ marginTop: 0, color: '#388e3c' }}>Representative Query Details</h3>
                <div style={{ marginBottom: 10 }}><b>ID:</b> {selectedRepQuery.id}</div>
                <pre style={{ background: "#e8f5e9", padding: 14, borderRadius: 6, fontSize: 15 }}>{selectedRepQuery.query}</pre>
              </div>
            ) : (
              <div style={{ color: "#888", fontStyle: "italic" }}>Select a representative to view details.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainingQueriesTab;
