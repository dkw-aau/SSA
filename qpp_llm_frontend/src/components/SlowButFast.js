import React from "react";
import { useState, useEffect } from "react";
import "./SlowQueryResponse.css";

//THe query is slow but is predicted to be fast
const SlowButFast = ({ expectedRuntime, alternativeQueries, onSelectQuery }) => {
    const [elapsedTime, setElapsedTime] = useState(25);
    // Increment the elapsed time every second.
  useEffect(() => {
        const interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
        }, 1000);

        // Cleanup on unmount
        return () => clearInterval(interval);
    }, []);

    return (
    <div >
      {/* Timeout Warning - Bold */}
      <p className="timeout-warning">
        <strong>Your query was predicted to execute within {expectedRuntime}.</strong>
      </p>
        {/* Make the elapsed time really stand out */}
      <p className="elapsed-time">
        Elapsed Runtime: {elapsedTime}
        </p>
        <p className="timeout-warning">
        <strong>You may consider revising the query.</strong>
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

export default SlowButFast;
