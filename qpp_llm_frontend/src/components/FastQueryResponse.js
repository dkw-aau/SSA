import React from "react";
import './FastQueryResponse.css'; // You can create a CSS file to style it
import SparqlTable from "./SparqlTable";
const FastQueryResponse = ({rs, expectedRuntime, actualRT}) => {
  return (
    <div className="fast-response">
        <strong>Your query was predicted to execute within {expectedRuntime} and ran for {actualRT} secs!</strong>
        <SparqlTable filePath={rs}/>
    </div>
  );
};

export default FastQueryResponse;
