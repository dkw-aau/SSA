import React from "react";
import "./SlowQueryResponse.css";

const SlowQueryResponse = ({ expectedRuntime, alternativeQueries, onSelectQuery }) => {
  console.log(alternativeQueries)
    return (
    <div >
      {/* Timeout Warning - Bold */}
      <p className="timeout-warning">
        <strong>⚠️ Your query is expected to run for {expectedRuntime}.<br></br>
          Revising the query is recommended!</strong>
      </p>

      {/* Recommended Query as a Button */}
      <div className="recommended-query">
        <h3>Recommended Query Formulations:</h3>
          <div className="alternative-queries-grid">
        {alternativeQueries.map((query, index) => (
          <button key={index} className="alternative-query-btn" onClick={() => onSelectQuery(query.query_text)} title={query.explanation}>
            <pre>{query.query_text}</pre>
          </button>
        ))}
      </div>
      </div>

      {/* 3x2 Grid of Alternative Query Buttons */}

    </div>
  );
};

export default SlowQueryResponse;
