import React, { useState } from "react";
import './App.css';
import SparqlQueryApp from "./components/SparqlQueryApp";
import LLMPromptTab from "./components/LLMPromptTab";
import TrainingQueriesTab from "./components/TrainingQueriesTab";

function App() {
  const [tab, setTab] = useState("sparql");

  return (
    <div className="App">
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
        <button onClick={() => setTab("sparql")} style={{ marginRight: 10, fontWeight: tab === "sparql" ? "bold" : "normal" }}>
          SPARQL Query
        </button>
        <button onClick={() => setTab("llm")} style={{ marginRight: 10, fontWeight: tab === "llm" ? "bold" : "normal" }}>
          Prompt LLM
        </button>
        <button onClick={() => setTab("training")} style={{ fontWeight: tab === "training" ? "bold" : "normal" }}>
          Training Queries
        </button>
      </div>
      {tab === "sparql" && <SparqlQueryApp />}
      {tab === "llm" && <LLMPromptTab />}
      {tab === "training" && <TrainingQueriesTab />}
    </div>
  );
}

export default App;
