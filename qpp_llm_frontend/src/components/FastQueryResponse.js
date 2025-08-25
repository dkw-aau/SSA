import React from "react";
import './FastQueryResponse.css'; // You can create a CSS file to style it
import SparqlTable from "./SparqlTable";
const FastQueryResponse = ({rs, expectedRuntime, actualRT}) => {
  return (
    <div className="fast-response">
        <strong>Query executed successfully in {actualRT} seconds!</strong>
        <SparqlTable data={rs}/>
    </div>
  );
};

export default FastQueryResponse;
