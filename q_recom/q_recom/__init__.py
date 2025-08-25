import sys

import os


def add_to_pythonpath(directory):
    """Insert directory at the start of sys.path if it's not already included."""
    abs_directory = os.path.abspath(directory)
    if abs_directory not in sys.path:
        sys.path.insert(0, abs_directory)  # Insert at the beginning

# Example usage:
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN")
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN/PlanRGCN/trainer")
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN/PlanRGCN/feature_extraction")
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN/PlanRGCN/feature_representation")
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN/PlanRGCN/graph_construction")
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN/PlanRGCN/query_log_splitting")
add_to_pythonpath("/SmartSPARQLAdvisor/PlanRGCN/utils")
from pathlib import Path

if 'QG_JAR' not in os.environ.keys():
    os.environ['QG_JAR']='/PlanRGCN/PlanRGCN/qpe/target/qpe-1.0-SNAPSHOT.jar'


if 'QPP_JAR' not in os.environ.keys():
    os.environ['QPP_JAR']='/PlanRGCN/qpp/qpp_features/sparql-query2vec/target/sparql-query2vec-0.0.1.jar'