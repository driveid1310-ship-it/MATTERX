from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_ONLY_FALLBACK_SECRET = "dev-only-matterx-insecure-fallback-key-change-in-production"
INSECURE_SECRET_VALUES = {
    "",
    DEV_ONLY_FALLBACK_SECRET,
    "dev-matterx-secret-change-in-production",
    "change-me-to-a-64-char-random-hex-secret-in-production",
    "secret",
    "changeme",
}
DEFAULT_DEMO_PASSWORD = "MatterxDemo2026!"


class Settings(BaseSettings):
    """Application settings loaded from environment variables and optional .env file."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "MATTERX API"
    app_version: str = "1.0.0"
    api_v1_prefix: str = "/api/v1"
    env: str = Field(default="development", alias="MATTERX_ENV")
    log_level: str = Field(default="INFO", alias="MATTERX_LOG_LEVEL")
    log_format: str = Field(default="text", alias="MATTERX_LOG_FORMAT")

    cors_origins_raw: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        alias="MATTERX_CORS_ORIGINS",
    )

    secret_key: str = Field(
        default=DEV_ONLY_FALLBACK_SECRET,
        alias="MATTERX_SECRET_KEY",
    )
    access_token_expire_minutes: int = Field(
        default=30,
        alias="MATTERX_ACCESS_TOKEN_EXPIRE_MINUTES",
    )
    refresh_token_expire_days: int = Field(
        default=14,
        ge=1,
        le=90,
        alias="MATTERX_REFRESH_TOKEN_EXPIRE_DAYS",
    )
    cookie_domain: str | None = Field(default=None, alias="MATTERX_COOKIE_DOMAIN")
    cookie_samesite: str = Field(default="lax", alias="MATTERX_COOKIE_SAMESITE")
    cookie_secure: bool | None = Field(default=None, alias="MATTERX_COOKIE_SECURE")

    # Optional SMTP email delivery for email verification & password resets
    smtp_host: str = Field(default="", alias="SMTP_HOST")
    smtp_port: int = Field(default=587, ge=1, le=65535, alias="SMTP_PORT")
    smtp_user: str = Field(default="", alias="SMTP_USER")
    smtp_password: str = Field(default="", alias="SMTP_PASSWORD")
    smtp_from: str = Field(default="MATTERX <no-reply@matterx.science>", alias="SMTP_FROM")
    smtp_use_tls: bool = Field(default=True, alias="SMTP_USE_TLS")
    app_base_url: str = Field(default="http://localhost:3000", alias="MATTERX_APP_BASE_URL")

    # Demo researcher account controls (disabled by default in production)
    enable_demo_account: bool | None = Field(default=None, alias="MATTERX_ENABLE_DEMO_ACCOUNT")
    demo_account_email: str = Field(default="researcher@matterx.science", alias="MATTERX_DEMO_EMAIL")
    demo_account_password: str = Field(default=DEFAULT_DEMO_PASSWORD, alias="MATTERX_DEMO_PASSWORD")

    # Optional Google Sign-In (Google Identity Services ID-token flow; openid email profile)
    google_oauth_enabled: bool = Field(default=False, alias="GOOGLE_OAUTH_ENABLED")
    google_client_id: str = Field(default="", alias="GOOGLE_CLIENT_ID")

    # Local fallback uses SQLite if Postgres is not configured
    database_url: str = Field(
        default=f"sqlite+pysqlite:///{(Path(__file__).resolve().parents[2] / 'matterx.db').as_posix()}",
        validation_alias=AliasChoices("MATTERX_DATABASE_URL", "DATABASE_URL"),
    )

    # Rate limiting & proxy trust
    rate_limit_enabled: bool = Field(default=True, alias="MATTERX_RATE_LIMIT_ENABLED")
    rate_limit_window_seconds: int = Field(default=60, ge=1, alias="MATTERX_RATE_LIMIT_WINDOW_SECONDS")
    rate_limit_login_max: int = Field(default=10, ge=1, alias="MATTERX_RATE_LIMIT_LOGIN_MAX")
    rate_limit_register_max: int = Field(default=5, ge=1, alias="MATTERX_RATE_LIMIT_REGISTER_MAX")
    rate_limit_research_max: int = Field(default=20, ge=1, alias="MATTERX_RATE_LIMIT_RESEARCH_MAX")
    rate_limit_scanner_max: int = Field(default=10, ge=1, alias="MATTERX_RATE_LIMIT_SCANNER_MAX")
    rate_limit_refresh_max: int = Field(default=30, ge=1, alias="MATTERX_RATE_LIMIT_REFRESH_MAX")
    rate_limit_password_reset_max: int = Field(default=5, ge=1, alias="MATTERX_RATE_LIMIT_PASSWORD_RESET_MAX")
    redis_url: str = Field(default="", alias="REDIS_URL")
    trust_proxy_headers: bool = Field(default=False, alias="MATTERX_TRUST_PROXY_HEADERS")
    trusted_proxies_raw: str = Field(default="127.0.0.1,::1", alias="MATTERX_TRUSTED_PROXIES")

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
    scanner_max_upload_mb: int = Field(default=8, ge=1, le=50, alias="SCANNER_MAX_UPLOAD_MB")
    scanner_max_image_pixels: int = Field(default=20_000_000, ge=100_000, alias="SCANNER_MAX_IMAGE_PIXELS")

    # External scientific adapters
    pubchem_enabled: bool = Field(default=True, alias="PUBCHEM_ENABLED")
    crossref_mailto: str = Field(default="", alias="CROSSREF_MAILTO")
    openalex_api_key: str = Field(default="", alias="OPENALEX_API_KEY")
    lca_commons_api_key: str = Field(default="", alias="LCA_COMMONS_API_KEY")
    materials_project_api_key: str = Field(default="", alias="MATERIALS_PROJECT_API_KEY")
    semantic_scholar_api_key: str = Field(default="", alias="SEMANTIC_SCHOLAR_API_KEY")

    @property
    def is_production(self) -> bool:
        return self.env.strip().lower() in ("production", "prod")

    @property
    def is_google_auth_enabled(self) -> bool:
        return bool(self.google_oauth_enabled and self.google_client_id.strip())

    @property
    def is_demo_account_enabled(self) -> bool:
        if self.enable_demo_account is not None:
            return self.enable_demo_account
        return not self.is_production

    @model_validator(mode="after")
    def validate_runtime_security(self) -> "Settings":
        # Normalize cloud PaaS Postgres URLs (postgres:// or postgresql://) to psycopg3 driver
        raw_db = self.database_url.strip()
        if raw_db.startswith("postgres://"):
            self.database_url = "postgresql+psycopg://" + raw_db[len("postgres://") :]
        elif raw_db.startswith("postgresql://"):
            self.database_url = "postgresql+psycopg://" + raw_db[len("postgresql://") :]

        cleaned_secret = self.secret_key.strip()
        if self.is_production:
            if (
                cleaned_secret in INSECURE_SECRET_VALUES
                or len(cleaned_secret) < 32
                or len(set(cleaned_secret)) < 8
            ):
                raise ValueError(
                    "MATTERX_SECRET_KEY must be configured with a unique random secret (>= 32 chars) "
                    "when MATTERX_ENV=production."
                )
            if self.is_demo_account_enabled and self.demo_account_password == DEFAULT_DEMO_PASSWORD:
                raise ValueError(
                    "MATTERX_ENABLE_DEMO_ACCOUNT cannot use the public default password in production."
                )
        elif not cleaned_secret:
            self.secret_key = DEV_ONLY_FALLBACK_SECRET
        return self

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]

    @property
    def trusted_proxies(self) -> set[str]:
        return {ip.strip() for ip in self.trusted_proxies_raw.split(",") if ip.strip()}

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
    def is_cookie_secure(self) -> bool:
        if self.cookie_secure is not None:
            return self.cookie_secure
        return self.is_production

    @property
    def normalized_cookie_samesite(self) -> str:
        val = self.cookie_samesite.strip().lower()
        return val if val in ("lax", "strict", "none") else "lax"

    @property
    def is_smtp_configured(self) -> bool:
        return bool(self.smtp_host.strip() and self.smtp_from.strip())

    @property
    def is_vision_configured(self) -> bool:
        provider = self.vision_provider.strip().lower()
        if provider in ("", "none", "disabled"):
            return False
        return bool(self.vision_api_key and self.vision_model)


@lru_cache
def get_settings() -> Settings:
    return Settings()
