from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and optional .env file."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "MATTERX API"
    app_version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"
    env: str = Field(default="development", alias="MATTERX_ENV")
    log_level: str = Field(default="INFO", alias="MATTERX_LOG_LEVEL")

    cors_origins_raw: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        alias="MATTERX_CORS_ORIGINS",
    )

    secret_key: str = Field(
        default="dev-only-matterx-insecure-fallback-key-change-in-production",
        alias="MATTERX_SECRET_KEY",
    )
    access_token_expire_minutes: int = Field(
        default=1440,
        alias="MATTERX_ACCESS_TOKEN_EXPIRE_MINUTES",
    )

    # Local fallback uses SQLite if Postgres is not configured
    database_url: str = Field(
        default=f"sqlite+pysqlite:///{(Path(__file__).resolve().parents[2] / 'matterx.db').as_posix()}",
        alias="DATABASE_URL",
    )

    # Provider-independent LLM settings
    llm_provider: str = Field(default="none", alias="LLM_PROVIDER")
    llm_base_url: str = Field(default="https://api.openai.com/v1", alias="LLM_BASE_URL")
    llm_api_key: str = Field(default="", alias="LLM_API_KEY")
    llm_model: str = Field(default="gpt-4o-mini", alias="LLM_MODEL")

    # Provider-independent Embedding settings
    embedding_provider: str = Field(default="none", alias="EMBEDDING_PROVIDER")
    embedding_base_url: str = Field(default="", alias="EMBEDDING_BASE_URL")
    embedding_api_key: str = Field(default="", alias="EMBEDDING_API_KEY")
    embedding_model: str = Field(default="text-embedding-3-small", alias="EMBEDDING_MODEL")

    # Provider-independent Vision / Scanner settings
    vision_provider: str = Field(default="none", alias="VISION_PROVIDER")
    vision_base_url: str = Field(default="https://api.openai.com/v1", alias="VISION_BASE_URL")
    vision_api_key: str = Field(default="", alias="VISION_API_KEY")
    vision_model: str = Field(default="gpt-4o-mini", alias="VISION_MODEL")
    scanner_max_upload_mb: int = Field(default=8, alias="SCANNER_MAX_UPLOAD_MB")

    # External scientific adapters
    pubchem_enabled: bool = Field(default=True, alias="PUBCHEM_ENABLED")
    crossref_mailto: str = Field(default="", alias="CROSSREF_MAILTO")
    openalex_api_key: str = Field(default="", alias="OPENALEX_API_KEY")
    lca_commons_api_key: str = Field(default="", alias="LCA_COMMONS_API_KEY")

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]

    @property
    def is_llm_configured(self) -> bool:
        provider = self.llm_provider.strip().lower()
        if provider in ("", "none", "disabled"):
            return False
        if provider == "ollama":
            return bool(self.llm_base_url and self.llm_model)
        return bool(self.llm_api_key and self.llm_model)

    @property
    def is_embedding_configured(self) -> bool:
        provider = self.embedding_provider.strip().lower()
        if provider in ("", "none", "disabled"):
            return False
        if provider == "ollama":
            return bool(self.embedding_base_url or self.llm_base_url)
        return bool(self.embedding_api_key or self.llm_api_key)

    @property
    def is_vision_configured(self) -> bool:
        provider = self.vision_provider.strip().lower()
        if provider in ("", "none", "disabled"):
            return False
        return bool(self.vision_api_key and self.vision_model)


@lru_cache
def get_settings() -> Settings:
    return Settings()
