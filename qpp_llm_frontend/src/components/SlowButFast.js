import React from "react";
import { useState, useEffect } from "react";
import "./SlowQueryResponse.css";

// The query is slow but is predicted to be fast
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

    // Log the incoming alternativeQueries for debugging
    console.log('SlowButFast alternativeQueries:', alternativeQueries);
    let altQueries = Array.isArray(alternativeQueries) ? alternativeQueries : [];
    // Filter for objects with query_text and explanation
    altQueries = altQueries.filter(q => q && typeof q === 'object' && 'query_text' in q && 'explanation' in q);
    console.log('SlowButFast altQueries after filter:', altQueries);

    return (
        <div>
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
                    {altQueries.length > 0 ? (
                        altQueries.map((query, index) => (
                            <button key={index} className="alternative-query-btn" onClick={() => onSelectQuery(query.query_text)} title={query.explanation}>
                                <pre>{query.query_text}</pre>
                            </button>
                        ))
                    ) : (
                        <>
                            <p className="no-data">No recommended queries available.</p>
                            <pre style={{fontSize: '0.8em', color: '#888', background: '#f8f8f8', padding: '8px', borderRadius: '4px', overflowX: 'auto'}}>
                                {JSON.stringify(alternativeQueries, null, 2)}
                            </pre>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SlowButFast;
