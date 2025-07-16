from dataclasses import dataclass, field

@dataclass
class Config:
    llm_url = "http://localhost:11434/api/generate"