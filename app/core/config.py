import os
from typing import List
from pydantic import ConfigDict, field_validator
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Market Risk Intelligence & Volatility Agent"
    VERSION: str = "1.3.0"
    API_V1_STR: str = "/api/v1"
    
    # Base paths
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    MODEL_DIR: str = os.path.join(BASE_DIR, "models")
    
    # Model artifact filenames
    MODEL_PKL_PATH: str = os.path.join(MODEL_DIR, "volatility_lightgbm_v1.3.pkl")
    MODEL_META_PATH: str = os.path.join(MODEL_DIR, "model_metadata_v1.3.json")
    
    # Default Risk Engine Settings
    DEFAULT_EVT_CAP: float = 0.7497
    DEFAULT_EVT_CAP_EQUITY: float = 0.7497
    DEFAULT_EVT_CAP_CRYPTO: float = 1.8670
    SUPPORTED_TICKERS: List[str] = ["AAPL", "MSFT", "BTC-USD", "ETH-USD"]
    DEFAULT_CONFIDENCE: float = 0.95
    CACHE_TTL_SECONDS: int = 300
    
    # Explicit CORS Origins (override via CORS_ORIGINS env var if needed)
    CORS_ORIGINS: List[str] = [
        "https://autonomous-financial-risk-agent.vercel.app",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]
    CORS_ORIGIN_REGEX: str = r"^https://autonomous-financial-risk-agent(?:-[a-zA-Z0-9-]+)?\.vercel\.app$"

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v):
        if isinstance(v, str) and not v.startswith("["):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v

    model_config = ConfigDict(case_sensitive=True)

settings = Settings()
