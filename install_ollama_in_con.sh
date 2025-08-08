#!/bin/bash

# Download and install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Start Ollama service (if not already running)
ollama serve &

# Wait a few seconds to ensure the service is up
sleep 5

# Pull the Llama2 model
ollama pull llama2

echo "Ollama installed and Llama2 model pulled."