from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.session import get_db
from app.models import User

pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')
oauth2_scheme = OAuth2PasswordBearer(tokenUrl='/api/auth/login')
def hash_password(value: str): return pwd_context.hash(value)
def verify_password(value: str, hashed: str): return pwd_context.verify(value, hashed)
def create_access_token(user: User):
    payload={'sub':user.id,'org':user.organization_id,'exp':datetime.now(timezone.utc)+timedelta(minutes=settings.access_token_expire_minutes)}
    return jwt.encode(payload, settings.secret_key, algorithm='HS256')
def current_user(token: str=Depends(oauth2_scheme), db: Session=Depends(get_db)) -> User:
    error=HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid or expired authentication token', headers={'WWW-Authenticate':'Bearer'})
    try: payload=jwt.decode(token, settings.secret_key, algorithms=['HS256']); user_id=payload.get('sub')
    except JWTError: raise error
    user=db.get(User,user_id)
    if not user or not user.is_active: raise error
    return user
