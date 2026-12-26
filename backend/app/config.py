from uuid import UUID
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
from pydantic import Field

class Settings(BaseSettings):
    DATABASE_URL: str = Field(pattern=r"^postgresql\+asyncpg://.+")
    
    JWT_SECRET_KEY: str = Field(min_length=32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    CONTRACTOR_HALLS: dict[UUID, UUID] = Field(default_factory=dict)
    OPENROUTER_API_KEY: str = ""
    EMAIL_SENDER: str = ""
    EMAIL_PASSWORD: str = ""
    
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ]

    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

settings = Settings()
