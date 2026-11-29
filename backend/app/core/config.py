from functools import lru_cache
from pathlib import Path
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_FILE = Path(__file__).resolve().parents[2] / '.env'

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(_ENV_FILE), env_file_encoding='utf-8', extra='ignore')
    database_url: str = 'sqlite:///./agentshield.db'
    secret_key: str = 'dev-only-change-this-secret'
    access_token_expire_minutes: int = 60
    environment: str = 'development'
    cors_origins: list[str] | str = ['http://localhost:5173']
    seed_admin_email: str = ''
    seed_admin_password: str = ''

    @model_validator(mode='after')
    def validate_production(self):
        if self.environment.lower() == 'production':
            if self.secret_key == 'dev-only-change-this-secret' or len(self.secret_key) < 32:
                raise ValueError('SECRET_KEY must be a random value of at least 32 characters in production')
            if self.is_sqlite: raise ValueError('DATABASE_URL must use PostgreSQL in production')
            if not self.cors_origins: raise ValueError('CORS_ORIGINS must be explicitly configured in production')
        return self

    @field_validator('cors_origins', mode='before')
    @classmethod
    def parse_origins(cls, value):
        return [item.strip() for item in value.split(',')] if isinstance(value, str) else value

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith('sqlite')

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
