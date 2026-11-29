from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Policy, User
from app.schemas.common import Page, Message
from app.schemas.resources import PolicyCreate, PolicyOut, PolicyUpdate
from app.security.auth import current_user
from app.services.audit import record
router=APIRouter(prefix='/policies',tags=['Policies'])
def get_owned(db,id,org):
    row=db.scalar(select(Policy).where(Policy.id==id,Policy.organization_id==org))
    if not row: raise HTTPException(404,'Policy not found')
    return row
@router.get('',response_model=Page)
def list_policies(page:int=Query(1,ge=1),page_size:int=Query(25,ge=1,le=100),db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(Policy).where(Policy.organization_id==user.organization_id); total=db.scalar(select(func.count()).select_from(q.subquery())); items=db.scalars(q.order_by(Policy.created_at.desc()).offset((page-1)*page_size).limit(page_size)).all(); return Page(items=jsonable_encoder(items),total=total,page=page,page_size=page_size)
@router.post('',response_model=PolicyOut,status_code=201)
def create_policy(payload:PolicyCreate,db:Session=Depends(get_db),user:User=Depends(current_user)):
    row=Policy(**payload.model_dump(),organization_id=user.organization_id); db.add(row); db.flush(); record(db,user.id,user.organization_id,'POLICY_CREATED','policy',row.id); db.commit(); db.refresh(row); return row
@router.get('/{policy_id}',response_model=PolicyOut)
def get_policy(policy_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)): return get_owned(db,policy_id,user.organization_id)
@router.patch('/{policy_id}',response_model=PolicyOut)
def update_policy(policy_id:str,payload:PolicyUpdate,db:Session=Depends(get_db),user:User=Depends(current_user)):
    row=get_owned(db,policy_id,user.organization_id)
    for k,v in payload.model_dump(exclude_unset=True).items(): setattr(row,k,v)
    record(db,user.id,user.organization_id,'POLICY_UPDATED','policy',row.id); db.commit(); db.refresh(row); return row
@router.delete('/{policy_id}',response_model=Message)
def delete_policy(policy_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)):
    row=get_owned(db,policy_id,user.organization_id); db.delete(row); record(db,user.id,user.organization_id,'POLICY_DELETED','policy',row.id); db.commit(); return Message(message='Policy deleted')
