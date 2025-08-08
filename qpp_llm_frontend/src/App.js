import React, { useState } from "react";
import './App.css';
import SparqlQueryApp from "./components/SparqlQueryApp";
import LLMPromptTab from "./components/LLMPromptTab";

function App() {
  const [tab, setTab] = useState("sparql");

  return (
    <div className="App">
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
        <button onClick={() => setTab("sparql")} style={{ marginRight: 10, fontWeight: tab === "sparql" ? "bold" : "normal" }}>
          SPARQL Query
        </button>
        <button onClick={() => setTab("llm")} style={{ fontWeight: tab === "llm" ? "bold" : "normal" }}>
          Prompt LLM
        </button>
      </div>
      {tab === "sparql" && <SparqlQueryApp />}
      {tab === "llm" && <LLMPromptTab />}
    </div>
  );
}

export default App;
