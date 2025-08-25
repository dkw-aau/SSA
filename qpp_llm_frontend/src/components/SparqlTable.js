import React, { useState, useEffect } from "react";
import "./SparqlTable.css";

const SparqlTable = ({ data: sparqlData }) => {
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (sparqlData?.head?.vars && sparqlData?.results?.bindings) {
      setColumns(sparqlData.head.vars);
      setData(sparqlData.results.bindings.slice(0, 10));
    } else {
      setColumns([]);
      setData([]);
    }
    setLoading(false);
  }, [sparqlData]);

  return (
    <div className="sparql-container">
      {loading ? (
        <p className="loading">Loading ...</p>
      ) : (
        <>
          <h2>SPARQL | Results Table (Result Size: {sparqlData?.results?.bindings.length || 0})</h2>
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
