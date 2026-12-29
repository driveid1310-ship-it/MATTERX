from pydantic import BaseModel, Field


class APIErrorDetail(BaseModel):
    code: str
    message: str
    details: dict | list | None = None


class PaginatedMeta(BaseModel):
    total: int
    limit: int
    offset: int


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    database_connected: bool
    database_dialect: str
    materials_count: int
    routes_count: int
    llm_configured: bool
    llm_provider: str
    embedding_configured: bool
    vision_configured: bool
    vision_provider: str
    pubchem_enabled: bool = Field(default=True)
    demo_login_enabled: bool = Field(default=False)
    google_auth_enabled: bool = Field(default=False)
    redis_status: str = Field(default="not_configured")
