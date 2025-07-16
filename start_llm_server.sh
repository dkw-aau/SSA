
MODEL="deepseek-r1"
MODEL="mistral:7b"
MODEL="phi3:3.8b"
docker run --rm -d \
  -v ollama:/root/.ollama \
  -p 11434:11434 \
  --name ollama \
  ollama/ollama

docker run --rm --runtime=nvidia --gpus all -d \
  -v ollama:/root/.ollama \
  -p 11434:11434 \
  --name ollama \
  ollama/ollama


# Then start a model session (e.g., in a script or shell)
docker exec ollama ollama run $MODEL



### for testing of llm
echo """curl http://localhost:11434/api/generate -d '{
  \"model\": \"$MODEL\",
  \"prompt\": \"Why is the sky blue?\",
  \"stream\": false
}'"""
