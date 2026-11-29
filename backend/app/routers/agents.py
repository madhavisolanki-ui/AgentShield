from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Agent, User
from app.schemas.common import Page, Message
from app.schemas.resources import AgentCreate, AgentCreated, AgentOut, AgentUpdate
from app.security.auth import current_user
from app.security.agent_identity import encrypt_agent_credential, hash_agent_credential, new_agent_credential
from app.services.audit import record
router=APIRouter(prefix='/agents',tags=['Agents'])
def owned(db,uid,org):
    row=db.scalar(select(Agent).where(Agent.id==uid,Agent.organization_id==org))
    if not row: raise HTTPException(404,'Agent not found')
    return row
@router.get('',response_model=Page)
def list_agents(page:int=Query(1,ge=1),page_size:int=Query(25,ge=1,le=100),db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(Agent).where(Agent.organization_id==user.organization_id); total=db.scalar(select(func.count()).select_from(q.subquery())); items=db.scalars(q.order_by(Agent.created_at.desc()).offset((page-1)*page_size).limit(page_size)).all(); return Page(items=jsonable_encoder(items),total=total,page=page,page_size=page_size)
@router.post('',response_model=AgentCreated,status_code=201)
def create_agent(payload:AgentCreate,db:Session=Depends(get_db),user:User=Depends(current_user)):
    if db.scalar(select(Agent).where(Agent.organization_id==user.organization_id,Agent.external_id==payload.external_id)): raise HTTPException(409,'Agent external_id already exists')
    credential=new_agent_credential(); row=Agent(**payload.model_dump(),organization_id=user.organization_id,credential_hash=hash_agent_credential(credential),credential_prefix=credential[:12],credential_ciphertext=encrypt_agent_credential(credential)); db.add(row); db.flush(); record(db,user.id,user.organization_id,'AGENT_CREATED','agent',row.id); db.commit(); db.refresh(row); return {**row.__dict__, 'credential': credential}
@router.get('/{agent_id}',response_model=AgentOut)
def get_agent(agent_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)): return owned(db,agent_id,user.organization_id)
@router.patch('/{agent_id}',response_model=AgentOut)
def update_agent(agent_id:str,payload:AgentUpdate,db:Session=Depends(get_db),user:User=Depends(current_user)):
    row=owned(db,agent_id,user.organization_id)
    for k,v in payload.model_dump(exclude_unset=True).items(): setattr(row,k,v)
    record(db,user.id,user.organization_id,'AGENT_UPDATED','agent',row.id); db.commit(); db.refresh(row); return row
@router.delete('/{agent_id}',response_model=Message)
def delete_agent(agent_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)):
    row=owned(db,agent_id,user.organization_id); db.delete(row); record(db,user.id,user.organization_id,'AGENT_DELETED','agent',row.id); db.commit(); return Message(message='Agent deleted')
