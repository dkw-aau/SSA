export let mockData = JSON.parse('{"head": {"link": [], "vars": ["o", "o2"]}, "results": {"distinct": false, "ordered": true, "bindings": [{"o": {"type": "uri", "value": "http://dbpedia.org/resource/Comcast_SportsNet_Philadelphia"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Bala_Cynwyd,_Pennsylvania"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Comcast_SportsNet_Philadelphia"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Bala_Cynwyd,_Pennsylvania"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Spike_TV"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Concord,_North_Carolina"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Heartland_(TV_network)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Concord,_North_Carolina"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Ministry_of_Trade,_Industry_and_Cooperatives_(Uganda)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Kampala"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/CPAC_(TV_channel)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Ottawa,_Ontario"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Pakistan_Nuclear_Regulatory_Authority"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Islamabad_Capital_Territory"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Pakistan_National_Command_Authority"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Islamabad_Capital_Territory"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Nuclear_Regulatory_Commission"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Germantown,_Montgomery_County,_Maryland"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Energy_Research_and_Development_Administration"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Germantown,_Montgomery_County,_Maryland"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/United_States_Department_of_Energy"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Germantown,_Montgomery_County,_Maryland"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/D8_(TV_channel)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Puteaux"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_Transport_(1930\u201332)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_Markets_(1930\u20131932)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_Commerce_(Australia)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Prime_Minister\'s_Department_(Australia)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_the_Interior_(1932\u201339)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_the_Interior_(1939\u201372)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_Supply_and_Development_(1939\u201342)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}, {"o": {"type": "uri", "value": "http://dbpedia.org/resource/Department_of_the_Prime_Minister_and_Cabinet_(Australia)"}, "o2": {"type": "uri", "value": "http://dbpedia.org/resource/Collins_Street,_Melbourne"}}]}}');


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
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT DISTINCT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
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
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT DISTINCT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\tFILTER EXISTS { ?ancestor dbo:birthPlace ?bp }\n}",
    "explanation": "Returns ancestor entities with known birthplaces."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/France\"))\n}",
    "explanation": "Focuses on ancestors from France to limit result set."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT DISTINCT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\t?ancestor a dbo:Person .\n}",
    "explanation": "Explores birthplaces of people without deep relation traversal."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT DISTINCT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/United_States\"))\n}",
    "explanation": "Adds filter to constrain to US birthplaces."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\nPREFIX dbr: <http://dbpedia.org/resource/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\tdbr:Angela_Merkel dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Example of another fixed entity with one-level parent."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT DISTINCT ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n}",
    "explanation": "Minimal pattern to return ancestor birthplaces only."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT DISTINCT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent{1,2} ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/England\"))\n}",
    "explanation": "Reduces volume with geographical constraint (England)."
  }
]
,

  "PREFIX dbo: <http://dbpedia.org/ontology/> SELECT ?ancestor ?birthPlace WHERE { ?person dbo:parent+ ?ancestor . ?person dbo:birthPlace ?personBirthPlace . ?ancestor dbo:birthPlace ?birthPlace . FILTER (?birthPlace != ?personBirthPlace) }":[
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent+ ?ancestor .\n\t?person dbo:birthPlace ?personBirthPlace .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/United_States\") \n\t&& !STRSTARTS(STR(?personBirthPlace), \"http://dbpedia.org/resource/United_States\"))\n}",
    "explanation": "Simplified property path and constrained filter to US birthplace."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STR(?birthPlace) = \"http://dbpedia.org/resource/France\")\n}",
    "explanation": "Focused on ancestors born in France to reduce result set."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/London\"))\n}",
    "explanation": "Narrowed down to London-related birthplaces for faster response."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace <http://dbpedia.org/resource/United_States> .\n}",
    "explanation": "Avoided variable birthplace and used constant RDF term."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace <http://dbpedia.org/resource/Germany> .\n}",
    "explanation": "Used constant birthplace to speed up joins."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?person dbo:birthPlace <http://dbpedia.org/resource/France> .\n}",
    "explanation": "Targeting persons born in France to trim dataset."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace <http://dbpedia.org/resource/Italy> .\n}",
    "explanation": "Specific birthplace filter with RDF term for efficiency."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/California\"))\n}",
    "explanation": "Filtered for birthplaces in California."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER regex(STR(?birthPlace), \"France\")\n}",
    "explanation": "Regex filter limited to France."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STR(?birthPlace) = \"http://dbpedia.org/resource/Canada\")\n}",
    "explanation": "No joins, just focused on ancestors with Canadian birthplace."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER regex(STR(?birthPlace), \"New_York\")\n}",
    "explanation": "Regex to speed up filter match using place name."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\tFILTER EXISTS { ?ancestor dbo:birthPlace <http://dbpedia.org/resource/England> }\n}",
    "explanation": "Used EXISTS for condition on constant birthplace."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER regex(STR(?birthPlace), \"Tokyo\")\n}",
    "explanation": "Standalone ancestor query to simplify computation."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\tFILTER EXISTS {\n\t\t?ancestor dbo:birthPlace <http://dbpedia.org/resource/Australia>\n\t}\n}",
    "explanation": "Ancestor filtering via EXISTS with RDF birthplace."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\tFILTER NOT EXISTS {\n\t\t?ancestor dbo:birthPlace <http://dbpedia.org/resource/United_Kingdom>\n\t}\n}",
    "explanation": "Filtered out ancestors born in UK using NOT EXISTS."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER regex(STR(?birthPlace), \"Germany\")\n}",
    "explanation": "Regex speeds up matching German-related birthplaces."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace <http://dbpedia.org/resource/Spain> .\n}",
    "explanation": "Simple path with constant place for performance."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?person ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/India\"))\n}",
    "explanation": "Restricted to India to reduce result set."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?person dbo:parent ?ancestor .\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER regex(STR(?birthPlace), \"Los_Angeles\")\n}",
    "explanation": "Optimized query with localized regex."
  },
  {
    "query_text": "PREFIX dbo: <http://dbpedia.org/ontology/>\n\nSELECT ?ancestor ?birthPlace WHERE {\n\t?ancestor dbo:birthPlace ?birthPlace .\n\tFILTER(STRSTARTS(STR(?birthPlace), \"http://dbpedia.org/resource/Mexico\"))\n}",
    "explanation": "No parent traversal; direct birthplace query on ancestors."
  }
    ],
  "SELECT ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/successor>+ ?o . ?s <http://dbpedia.org/ontology/headquarter> ?o2}": [
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o . \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Limits the successor path length to 2, reducing complexity."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,3} ?o . \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Limits the successor path length to 3 for slightly broader reach."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1} ?o . \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Restricts successor path to direct successors only."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,4} ?o . \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Allows up to 4 levels in the successor chain while keeping a cap."
    },
    {
        "query_text": "SELECT ?s ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Focuses only on entities with headquarters, removing successor traversal."
    },
    {
        "query_text": "SELECT ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o \n}",
        "explanation": "Retrieves only successors up to 2 steps, omitting headquarters."
    },
    {
        "query_text": "SELECT ?s ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o \n}",
        "explanation": "Returns both subjects and successors with a limited path length."
    },
    {
        "query_text": "SELECT ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,3} ?o \n}",
        "explanation": "Allows up to 3 successor steps but removes headquarters condition."
    },
    {
        "query_text": "SELECT ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Retrieves only headquarters without successor traversal."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o . \n\tOPTIONAL { \n\t\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n\t} \n}",
        "explanation": "Makes headquarters retrieval optional, reducing constraints."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {2,3} ?o . \n\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Starts successor traversal from depth 2, skipping direct successors."
    },
    {
        "query_text": "SELECT ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,4} ?o \n}",
        "explanation": "Expands successor depth to 4 while simplifying results."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o . \n\tOPTIONAL { \n\t\t?s <http://dbpedia.org/ontology/headquarter> ?o2 \n\t} \n\tFILTER(BOUND(?o2)) \n}",
        "explanation": "Ensures only results with headquarters are returned."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,3} ?o . \n\tOPTIONAL { \n\t\t?o <http://dbpedia.org/ontology/headquarter> ?o2 \n\t} \n}",
        "explanation": "Shifts headquarters condition to successor entities instead of subject."
    },
    {
        "query_text": "SELECT ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1} ?o \n}",
        "explanation": "Retrieves only direct successors without additional constraints."
    },
    {
        "query_text": "SELECT ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {2} ?o \n}",
        "explanation": "Skips direct successors and retrieves second-level successors only."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o . \n\t?o <http://dbpedia.org/ontology/headquarter> ?o2 \n}",
        "explanation": "Applies headquarters condition to the successor instead of the subject."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,2} ?o . \n\t?o2 <http://dbpedia.org/ontology/headquarter> ?s \n}",
        "explanation": "Checks if headquarters have a reverse relation to the subject."
    },
    {
        "query_text": "SELECT ?s ?o \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,3} ?o \n}",
        "explanation": "Returns subject-successor pairs with up to 3 path steps."
    },
    {
        "query_text": "SELECT ?o ?o2 \nWHERE { \n\t?s <http://dbpedia.org/ontology/successor> {1,3} ?o . \n\t?o2 <http://dbpedia.org/ontology/headquarter> ?o \n}",
        "explanation": "Filters results by checking if successors have headquarters."
    }
],

"SELECT  ?o2 ?o3 WHERE { ?s <http://dbpedia.org/ontology/parent>+ ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . ?s <http://dbpedia.org/ontology/birthPlace> ?o3 . FILTER( ?o3 != ?o2) }" :[
  {
      "query_text": "SELECT ?o2 ?o3 WHERE {\n\t?s <http://dbpedia.org/ontology/parent> ?o .\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n\t?s <http://dbpedia.org/ontology/birthPlace> ?o3 .\n}",
      "explanation": "Removes the property path operator and FILTER condition to improve execution speed."
  },
  {
      "query_text": "SELECT ?o2 ?o3 WHERE {\n\t?s <http://dbpedia.org/ontology/parent> {1,2} ?o .\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n\t?s <http://dbpedia.org/ontology/birthPlace> ?o3 .\n}",
      "explanation": "Limits the path length to at most 2 to reduce computation."
  },
  {
      "query_text": "SELECT ?o2 WHERE {\n\t?s <http://dbpedia.org/ontology/parent> ?o .\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n}",
      "explanation": "Removes one triple pattern to simplify the query."
  },
  {
      "query_text": "SELECT ?o3 WHERE {\n\t?s <http://dbpedia.org/ontology/birthPlace> ?o3 .\n}",
      "explanation": "Focuses only on birthplaces of subjects to make the query run faster."
  },
  {
      "query_text": "SELECT ?s ?o2 WHERE {\n\t?s <http://dbpedia.org/ontology/parent> {1,1} ?o .\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n}",
      "explanation": "Limits parent relationship to direct parents only for better performance."
  },
  {
      "query_text": "SELECT ?o2 ?o3 WHERE {\n\t?s <http://dbpedia.org/ontology/parent> {1,3} ?o .\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n\t?s <http://dbpedia.org/ontology/birthPlace> ?o3 .\n}",
      "explanation": "Allows up to 3 generations to balance depth and performance."
  },
  {
      "query_text": "SELECT ?o2 WHERE {\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n}",
      "explanation": "Extracts birthplace data without any complex relationships."
  },
  {
      "query_text": "SELECT DISTINCT ?o2 ?o3 WHERE {\n\t?s <http://dbpedia.org/ontology/parent> {1,2} ?o .\n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 .\n\t?s <http://dbpedia.org/ontology/birthPlace> ?o3 .\n}",
      "explanation": "Uses DISTINCT to reduce redundant results, improving efficiency."
  },
  {
      "query_text": "SELECT ?s WHERE {\n\t?s <http://dbpedia.org/ontology/parent> ?o .\n}",
      "explanation": "Returns only subjects with parents, avoiding complex joins."
  },
  {
      "query_text": "SELECT ?o WHERE {\n\t?s <http://dbpedia.org/ontology/parent> ?o .\n}",
      "explanation": "Focuses only on parent relationships for better query response time."
  }
],
"SELECT ?s ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent>+ ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }":[
  {
    "query_text": "SELECT ?s ?o ?o2 WHERE { \n\t?s <http://dbpedia.org/ontology/parent> {1,2} ?o . \n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 \n}",
    "explanation": "Limits the path length to 2 hops, reducing execution time."
  },
  {
    "query_text": "SELECT ?s ?o ?o2 WHERE { \n\t?s <http://dbpedia.org/ontology/parent> {1} ?o . \n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 \n}",
    "explanation": "Limits the path length to 1 hop, ensuring a very fast response."
  },
  {
    "query_text": "SELECT ?s ?o2 WHERE { \n\t?s <http://dbpedia.org/ontology/parent> ?o . \n\t?o <http://dbpedia.org/ontology/birthPlace> ?o2 \n}",
    "explanation": "Removes redundant variable ?o, simplifying the query."
  },
  {
    "query_text": "SELECT ?s ?o WHERE { \n\t?s <http://dbpedia.org/ontology/parent> {1,2} ?o \n}",
    "explanation": "Removes birthPlace condition, making the query faster and allowing the user to refine it iteratively."
  },
  {
    "query_text": "SELECT ?s ?o WHERE { ?s <http://dbpedia.org/ontology/parent> {1} ?o }",
    "explanation": "Further reduces complexity by limiting to a single hop."
  },
  {
    "query_text": "SELECT ?s ?o WHERE { ?s <http://dbpedia.org/ontology/parent> ?o . FILTER EXISTS { ?o <http://dbpedia.org/ontology/birthPlace> ?o2 } }",
    "explanation": "Uses FILTER EXISTS to ensure ?o has a birthplace while reducing execution time."
  },
  {
    "query_text": "SELECT ?s ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> {1} ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 } OPTIONAL { ?o <http://dbpedia.org/ontology/spouse> ?s2 }",
    "explanation": "Adds an OPTIONAL clause to fetch additional information while maintaining efficiency."
  },
  {
    "query_text": "SELECT DISTINCT ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> {1,2} ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 }",
    "explanation": "Removes ?s variable and ensures unique results, improving performance."
  },
  {
    "query_text": "SELECT ?s ?o WHERE { ?s <http://dbpedia.org/ontology/parent> {1} ?o . OPTIONAL { ?o <http://dbpedia.org/ontology/birthPlace> ?o2 } }",
    "explanation": "Uses OPTIONAL for birthplace, preventing slow query execution if birthPlace data is missing."
  },
  {
    "query_text": "SELECT ?s ?o ?o2 WHERE { ?s <http://dbpedia.org/ontology/parent> {1,2} ?o . ?o <http://dbpedia.org/ontology/birthPlace> ?o2 . FILTER(STRSTARTS(STR(?o2), \"http://dbpedia.org/resource/\")) }",
    "explanation": "Applies a FILTER to restrict birthPlace results to DBpedia resources, reducing response time."
  }
]


};