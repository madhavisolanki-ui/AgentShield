from fastapi import HTTPException, status
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Agent
from app.core.config import settings
from cryptography.fernet import Fernet
import base64, hashlib

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')
def _cipher(): return Fernet(base64.urlsafe_b64encode(hashlib.sha256(settings.secret_key.encode()).digest()))
def encrypt_agent_credential(credential: str) -> str: return _cipher().encrypt(credential.encode()).decode()
def decrypt_agent_credential(ciphertext: str) -> str: return _cipher().decrypt(ciphertext.encode()).decode()

def new_agent_credential() -> str:
    import secrets
    return 'ash_' + secrets.token_urlsafe(32)

def hash_agent_credential(credential: str) -> str:
    return pwd_context.hash(credential)

def verify_agent_credential(db: Session, agent_id: str, credential: str, organization_id: str | None = None) -> Agent:
    query = select(Agent).where(Agent.id == agent_id, Agent.is_active.is_(True))
    if organization_id is not None:
        query = query.where(Agent.organization_id == organization_id)
    agent = db.scalar(query)
    if not agent or not agent.credential_hash or not pwd_context.verify(credential, agent.credential_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Agent identity verification failed')
    return agent
