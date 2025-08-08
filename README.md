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

- `PlanRGCN/` — Implementation of the **PlanRGCN** model for SPARQL Query Performance Prediction
- `qpp_llm_frontend/` — Web-based query editor and interface for user interaction
- `q_recom/prompt_gen.py` — Prompt templates used for LLM-based query reformulation

## 🚀 Getting Started

### Prerequisites

- Docker
- Python 3.10+
- PyTorch
- Node.js (for frontend)
- A local or public SPARQL endpoint
- Trained PlanRGCN model and KG statistics (see `PlanRGCN/README.md` for details on feature extraction and training a new model)
- Either an LLM API (ChatGPT API) or an LLM server running (see start_llm_server.ssh for an opensource version)


### Installation

Clone the repository:

```bash
git clone git@github.com:dkw-aau/SSA.git
cd SSA

```
Build the docker image
```bash
docker build -t ssa:default -F dockerfiles/Dockerfile_nodejs .
```
### Ollama LLMs
```

apt-get update -y && apt install pciutils lshw
curl -fsSL https://ollama.com/install.sh | sh
ollama serve &
```
To install models:
```
ollama pull {LLM model}
```

```
ollama pull llama2
```


## 📃 License

## 📄 Citation
```typescript
@article{mohanaraj2025ssa,
  title     = {Smart SPARQL Advisor: Guiding Users in Query Formulation with Performance Prediction},
  author    = {Abiram Mohanaraj and Matteo Lissandrini and Katja Hose},
  journal   = {PVLDB},
  volume    = {X},
  number    = {X},
  year      = {2025}
}
```



