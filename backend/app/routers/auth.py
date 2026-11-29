from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Organization, User
from app.schemas.auth import *
from app.security.auth import *
from app.services.audit import record
router=APIRouter(prefix='/auth',tags=['Authentication'])
@router.post('/register',response_model=TokenResponse,status_code=201)
def register(payload:RegisterRequest,db:Session=Depends(get_db)):
    if db.scalar(select(User).where(User.email==payload.email)): raise HTTPException(409,'Email is already registered')
    org=Organization(name=payload.organization_name,slug=payload.organization_name.lower().replace(' ','-')+'-'+payload.email.split('@')[0]); user=User(email=payload.email,full_name=payload.full_name,password_hash=hash_password(payload.password),organization=org); db.add(user); db.flush(); record(db,user.id,org.id,'USER_REGISTERED','user',user.id); db.commit(); db.refresh(user); return TokenResponse(access_token=create_access_token(user),user=user)
@router.post('/login',response_model=TokenResponse)
def login(payload:LoginRequest,db:Session=Depends(get_db)):
    user=db.scalar(select(User).where(User.email==payload.email))
    if not user or not verify_password(payload.password,user.password_hash): raise HTTPException(status.HTTP_401_UNAUTHORIZED,'Invalid email or password')
    return TokenResponse(access_token=create_access_token(user),user=user)
@router.get('/me',response_model=UserOut)
def me(user:User=Depends(current_user)): return user
@router.patch('/me',response_model=UserOut)
def update_me(payload:UserUpdate,db:Session=Depends(get_db),user:User=Depends(current_user)):
    for key,value in payload.model_dump(exclude_unset=True).items(): setattr(user,key,value)
    record(db,user.id,user.organization_id,'PROFILE_UPDATED','user',user.id); db.commit(); db.refresh(user); return user
