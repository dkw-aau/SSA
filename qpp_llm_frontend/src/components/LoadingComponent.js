import './LoadingComponent.css';

function LoadingComponent({ runtime }) {
    return (
        <div className="loading-container">
            <div className="spinner"></div>
            <p className="loading-text">Query is executing... Please wait.</p>
            <p className="stopwatch">Elapsed Time: {Math.floor(runtime || 0)}s</p>
        </div>
    );
}

export default LoadingComponent;
