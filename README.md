# Smart SPARQL Advisor

This repository contains the official implementation of **Smart SPARQL Advisor**, as presented in our PVLDB 2025 paper:  
**"Smart SPARQL Advisor: Guiding Users in Query Formulation with Performance Prediction"**

The system integrates learned Query Performance Prediction (QPP) with large language model (LLM)–based query reformulation to assist users in crafting performant SPARQL queries over Knowledge Graphs.

## 🔍 Overview

Writing SPARQL queries is often an iterative and time-consuming process, further exacerbated by long-running query executions that may result in timeouts.  
**Smart SPARQL Advisor (SSA)** addresses this challenge by:

- Predicting query runtimes *before execution* using a learned QPP model (PlanRGCN)
- Recommending *runtime-efficient alternative queries* via an LLM guided by learned query embeddings

## 📦 Repository Structure

- `qpp/` — Implementation of the **PlanRGCN** model for SPARQL Query Performance Prediction
- `frontend/` — Web-based query editor and interface for user interaction
- `prompts/` — Prompt templates used for LLM-based query reformulation

## 🚀 Getting Started

### Prerequisites

- Docker
- Python 3.10+
- PyTorch
- Node.js (for frontend)
- A local or public SPARQL endpoint
- Trained PlanRGCN model and KG statistics (see `qpp/README.md` for details on feature extraction and training a new model)

### Installation

Clone the repository:

```bash
git clone ...
cd SmartSPARQLAdvisor
```
Build the docker image
```bash
docker build -t ssa:default .
```


## 📃 License

## 📄 Citation
```typescript
@article{mohanaraj2025ssa,
  title     = {Smart SPARQL Advisor: Guiding Users in Query Formulation with Performance Prediction},
  author    = {Abiram Mohanaraj and Matteo Lissandrini and Katja Hose},
  journal   = {Proceedings of the VLDB Endowment (PVLDB)},
  volume    = {X},
  number    = {X},
  year      = {2025}
}
```



