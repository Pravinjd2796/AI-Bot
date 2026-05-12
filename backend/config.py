from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).parent / ".env",
        case_sensitive=False,
        extra="ignore",
    )

    openai_api_key: str
    chroma_persist_dir: str = "./data/chroma_db"
    whisper_model: str = "tiny.en"
    edge_tts_voice: str = "en-US-GuyNeural"

settings = Settings()

# Ensure data directories exist
Path(settings.chroma_persist_dir).mkdir(parents=True, exist_ok=True)
Path("./data/products").mkdir(parents=True, exist_ok=True)
Path("./data/conversations").mkdir(parents=True, exist_ok=True)
