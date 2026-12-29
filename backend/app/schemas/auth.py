from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=8, max_length=128)
    organization: str | None = Field(default=None, max_length=160)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class GoogleAuthRequest(BaseModel):
    credential: str = Field(min_length=20, max_length=8192)


class GoogleLinkRequest(BaseModel):
    credential: str = Field(min_length=20, max_length=8192)
    current_password: str = Field(min_length=1, max_length=128)


class RefreshTokenRequest(BaseModel):
    refresh_token: str | None = None


class LogoutRequest(BaseModel):
    refresh_token: str | None = None


class EmailOnlyRequest(BaseModel):
    email: EmailStr


class VerifyEmailRequest(BaseModel):
    token: str = Field(min_length=12, max_length=256)


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=12, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)


class AuthMessageResponse(BaseModel):
    message: str
    email_dispatched: bool | None = None


class UserOut(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: str
    organization: str | None = None
    is_active: bool
    email_verified: bool = False
    has_password: bool = True
    has_google: bool = False
    auth_provider: str = "local"
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"
    email_verification_sent: bool = False
    user: UserOut
