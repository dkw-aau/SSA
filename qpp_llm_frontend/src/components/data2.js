
export const alternativeQueryMap = {
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . }":[
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Replaces '+' with single-step parent to reduce complexity."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Limits parent path traversal to 2 steps."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Barack_Obama dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Anchors to a specific person to reduce result size."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent{1,1} ?ancestor .\n}",
    "explanation": "Retrieves only direct ancestors to reduce result volume."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor a dbo:Person .\n}",
    "explanation": "Drops person relation and only looks at birth places of people."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,1} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Simplifies by skipping person birthPlace and restricting parent path."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER EXISTS { ?person dbo:parent ?ancestor }\n}",
    "explanation": "Moves parent pattern inside FILTER EXISTS to improve performance."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Albert_Einstein dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Uses specific entity to speed up resolution."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/Germany\"))\n}",
    "explanation": "Focuses query on ancestors born in Germany."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Simple and fast query to explore birthPlace of any ancestor."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?birthPlace WHERE {\n\t?person dbo:birthPlace ?birthPlace .\n\t?person dbo:parent ?ancestor .\n}",
    "explanation": "Focuses on individuals with known parents and their birthplaces."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\tFILTER EXISTS { ?ancestor dbo:birthPlace ?bp }\n}",
    "explanation": "Uses EXISTS to avoid full joins and still relate to birthplace."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?birthPlace WHERE {\n\tdbr:Marie_Curie dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Uses a fixed person as anchor."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\tFILTER EXISTS { ?ancestor dbo:birthPlace ?bp }\n}",
    "explanation": "Returns ancestor entities with known birthplaces."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/France\"))\n}",
    "explanation": "Focuses on ancestors from France to limit result set."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor a dbo:Person .\n}",
    "explanation": "Explores birthplaces of people without deep relation traversal."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/United_States\"))\n}",
    "explanation": "Adds filter to constrain to US birthplaces."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Angela_Merkel dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Example of another fixed entity with one-level parent."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Minimal pattern to return ancestor birthplaces only."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT  ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/England\"))\n}",
    "explanation": "Reduces volume with geographical constraint (England)."
  }
],
    "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }": [
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,3} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person a dbo:Person .\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor a dbo:Person .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}",
    "explanation": "Adds ancestor and person types to increase selectivity and limits path traversal."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?person dbo:birthPlace ?personBirthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n\t?ancestor a dbo:Person .\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person a dbo:Person .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Barack_Obama dbo:parent{1,2} ?ancestor .\n\tdbr:Barack_Obama dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor a dbo:Person .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person rdf:type dbo:Person .\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?person dbo:birthPlace ?personBirthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?person dbo:birthPlace ?personBirthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n\t?person a dbo:Person .\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,1} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person rdf:type dbo:Person .\n\t?ancestor rdf:type dbo:Person .\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX foaf: <http://xmlns.com/foaf/0.1/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor foaf:name ?ancestorName .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?person dbo:parent{1,3} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor a dbo:Person .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person a dbo:Person .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?person dbo:parent{1,3} ?ancestor .\n\t?ancestor a dbo:Person .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Angela_Merkel dbo:parent{1,2} ?ancestor .\n\tdbr:Angela_Merkel dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Albert_Einstein dbo:parent{1,2} ?ancestor .\n\tdbr:Albert_Einstein dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(?birthPlace != ?personBirthPlace && bound(?birthPlace))\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?person a dbo:Person .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor rdfs:label ?label .\n\tFILTER (?birthPlace != ?personBirthPlace)\n}"
  }
],
};