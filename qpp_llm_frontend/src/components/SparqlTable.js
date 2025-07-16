import React, { useState, useEffect } from "react";
import "./SparqlTable.css";

async function loadJSON(filePath) {
    try {
        const response = await fetch(filePath);
        if (!response.ok) {
            throw new Error(`Failed to load JSON: ${response.status} ${response.statusText}`);
        }
        return await response.json(); // Return JSON data
    } catch (error) {
        console.error("Error loading JSON:", error);
        return null;
    }
}

const SparqlTable = ({ filePath }) => {
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [mockDataState, setMockDataState] = useState(null); // Store JSON data
  const [loading, setLoading] = useState(true); // Loading state

  useEffect(() => {
    async function fetchData() {
      setLoading(true); // Show loading state
      const jsonData = await loadJSON(filePath); // Load JSON data
      setMockDataState(jsonData); // Store data in state
      setLoading(false); // Data loaded, hide loading state

      if (jsonData?.head?.vars && jsonData?.results?.bindings) {
        setColumns(jsonData.head.vars);
        setData(jsonData.results.bindings.slice(0, 10));
      }
      console.log("File path" + filePath)
    }

    fetchData();
  }, [filePath]);

  return (
    <div className="sparql-container">
      {loading ? ( // Show loading screen while fetching data
        <p className="loading">Loading ...</p>
      ) : (
        <>
          <h2>SPARQL | Results Table (Result Size: {mockDataState?.results?.bindings.length})</h2>
          {data.length > 0 ? (
            <table className="sparql-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, index) => (
                  <tr key={index}>
                    {columns.map((col) => (
                      <td key={col}>
                        {row[col]?.type === "uri" ? (
                          <a href={row[col].value} target="_blank" rel="noopener noreferrer">
                            {row[col].value}
                          </a>
                        ) : (
                          row[col]?.value || "-"
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="no-data">No data available.</p>
          )}
        </>
      )}
    </div>
  );
};

export default SparqlTable;
