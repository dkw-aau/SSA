import { useState, useEffect } from "react";
import './LoadingComponent.css';

function LoadingComponent({ runtime }) {
    const [elapsedTime, setElapsedTime] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setElapsedTime(prev => prev + 1);
        }, 1000);

        const timeout = setTimeout(() => {
            clearInterval(interval);
        }, runtime * 1000);

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, [runtime]);

    return (
        <div className="loading-container">
            <div className="spinner"></div>
            <p className="loading-text">Query is executing... Please wait.</p>
            <p className="stopwatch">Elapsed Time: {elapsedTime}s</p>
        </div>
    );
}

export default LoadingComponent;
