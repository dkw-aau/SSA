import { useState } from "react";
import '../App.css';
import FastQueryResponse from "./FastQueryResponse";
import SlowQueryResponse from "./SlowQueryResponse";
import SlowButFast from "./SlowButFast";
import LoadingComponent from "./LoadingComponent";
import { spfmt } from 'sparql-formatter';
import {alternativeQueryMap} from "./data2"




function hashStringIgnoreSpaces(str) {
    return normalizeWhitespace(str); // Convert BigInt to string to ensure determinism across environments
}
function normalizeWhitespace(str) {
    return str.replace(/\s+/g, ' ').trim();
}

let precomputedRuntimes = {
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . }": "fast",
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }": "slow",
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/United_States\") && !STRSTARTS(STR(?personBirthPlace), \"http://dbpedia.org/resource/United_States\")) }" : "fast",
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person a dbo:Person . ?person dbo:parent{1,2} ?ancestor . ?ancestor a dbo:Person . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }":"fast",

    //Scenario Slow correct prediction
    "SELECT  ?o2 ?o3 WHERE { ?s <http://dbpedia.org/ontology/parent>+ ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . ?s <http://dbpedia.org/ontology/birthPlace> ?o3 . FILTER( ?o3 != ?o2) }": "slow",
    "SELECT ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . }" : "fast",
    
    //slow as fast (is actually slow
    "SELECT ?s ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent>+ ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }": "fast",
    "SELECT ?s ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }": "fast",

    // need fast query as fast
};

let intervalMapper = {
    "fast" : "[0 secs - 50.83 secs]",
    "med"  : "[0.04 secs - 50.83 secs]",
    "slow"  : "[50.83 secs - 120 secs (timeout)]"
}

precomputedRuntimes = Object.fromEntries(
    Object.entries(precomputedRuntimes).map(([key, value]) => [normalizeWhitespace(key), value])
);

const hashed_alternativeQueryMap = Object.fromEntries(
    Object.entries(alternativeQueryMap).map(([key, value]) => [hashStringIgnoreSpaces(key), value])
);

function extractQueryText(queryMap) {
  const result = {};

  for (const [key, queries] of Object.entries(queryMap)) {
    //result[key] = queries.map(query => formatSPARQLQuery(query.query_text));
    result[key] = queries.map(query => query);
  }

  return result;
}


const recordedRuntimes = {
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . }":120,
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }": 120,
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/United_States\") && !STRSTARTS(STR(?personBirthPlace), \"http://dbpedia.org/resource/United_States\")) }":14.7,
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person a dbo:Person . ?person dbo:parent{1,2} ?ancestor . ?ancestor a dbo:Person . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }":12.7,
    //another fast from slow as slow
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?ancestor dbo:birthPlace ?birthPlace . FILTER(STR(?birthPlace) = \"http://dbpedia.org/resource/France\") }": 11.8,
    // Scenario Slow correct prediction
    "SELECT  ?o2 ?o3 WHERE { ?s <http://dbpedia.org/ontology/parent>+ ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . ?s <http://dbpedia.org/ontology/birthPlace> ?o3 . FILTER( ?o3 != ?o2) }": 120,
    "SELECT ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . }": 4,

    // slow as fast (is actually slow)
    "SELECT ?s ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent>+ ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }": 120,
    "SELECT ?s ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }" : 8.6,
};

const q_res_path = {
    "SELECT ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . }": "/slow_scen_fast_query.json",
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person a dbo:Person . ?person dbo:parent{1,2} ?ancestor . ?ancestor a dbo:Person . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }":"/fast_with_pers_trips.json",
    "SELECT ?s ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }":"/slow_as_fast_scenario_res.json",
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/United_States\") && !STRSTARTS(STR(?personBirthPlace), \"http://dbpedia.org/resource/United_States\")) }":"/fast01_qr.json",
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?ancestor dbo:birthPlace ?birthPlace . FILTER(STR(?birthPlace) = \"http://dbpedia.org/resource/France\") }":"/fast02_qr.json"
}
const hashedRuntimes = Object.fromEntries(
    Object.entries(precomputedRuntimes).map(([key, value]) => [hashStringIgnoreSpaces(key), value])
);

const hashedActualRuntimes = Object.fromEntries(
    Object.entries(recordedRuntimes).map(([key, value]) => [hashStringIgnoreSpaces(key), value])
);
const queryTextMap = extractQueryText(hashed_alternativeQueryMap);

function SparqlQueryApp() {
    const [query, setQuery] = useState("");
    const [graphIri, setGraphIri] = useState("https://localhost:8890/sparql");
    const [qppModel, setQppModel] = useState("PlanRGCN");
    const [LLM, setLLM] = useState("GPT4o");
    const [evaluationResult, setEvaluationResult] = useState(null);
    const [alternativeQueries, setAlternativeQueries] = useState([]);
    const [expectedRuntime, setExpectedRuntime] = useState("");
    const [loading, setLoading] = useState(false); // Add loading state
    const [runtimeDuration, setRuntimeDuration] = useState(0);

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

    const executeQuery = () => {
        setEvaluationResult(null);
        console.log(`Query submitted using ${qppModel}`);
        console.log(`query: ${hashStringIgnoreSpaces(query)}`)
        const runtime = hashedRuntimes[hashStringIgnoreSpaces(query)];
        const actualRT = hashedActualRuntimes[hashStringIgnoreSpaces(query)] || 0; 
    
        setRuntimeDuration(actualRT); // Set the runtime duration
        setLoading(true); // Always start loading
    
        // Set a max wait time of 10 seconds if actualRT > 10
        let timeoutDuration = actualRT > 25 ? 25 : actualRT;
        if (runtime === "slow"){
            timeoutDuration = 0;
        }
    
        setTimeout(() => {
            setLoading(false); // Stop loading after timeoutDuration seconds
    
            if (runtime === "slow") {
                setExpectedRuntime(runtime);
                setAlternativeQueries(queryTextMap[hashStringIgnoreSpaces(query)] || []);
                setEvaluationResult("slow");
            } else if (runtime === "fast") {
                setExpectedRuntime(runtime);
                if (actualRT > 25) {
                    setAlternativeQueries(queryTextMap[hashStringIgnoreSpaces(query)] || []);
                    setEvaluationResult("slowButFast");
                } else {
                    setEvaluationResult("fast");
                }
            } else {
                setEvaluationResult("fast");
            }
        }, timeoutDuration * 1000);
    };
    

    const resetQuery = () => {
        setQuery("");
        setEvaluationResult(null);
        setAlternativeQueries([]);
        setQppModel("");
        setExpectedRuntime("");
        setLoading(false); // Reset loading state
    };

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
                    <option value="GPT4o">GPT4o</option>
                    <option value="GPT4o-mini">GPT4o-mini</option>
                    <option value="LLaMA 3.1">LLaMA</option>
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


            {evaluationResult === "fast" && !loading && <FastQueryResponse expectedRuntime={intervalMapper[expectedRuntime]} actualRT={recordedRuntimes[normalizeWhitespace( query)]} rs={q_res_path[normalizeWhitespace( query)]}/>}
            {evaluationResult === "slowButFast" && <SlowButFast expectedRuntime={intervalMapper[expectedRuntime]}
                    alternativeQueries={alternativeQueries}
                    onSelectQuery={handleSelectQuery}/>}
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
