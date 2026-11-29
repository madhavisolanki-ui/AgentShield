from fastapi import APIRouter, Depends, Query
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import AuditLog, User
from app.schemas.common import Page
from app.security.auth import current_user
router=APIRouter(prefix='/audit-logs',tags=['Audit'])
@router.get('',response_model=Page)
def logs(page:int=Query(1,ge=1),page_size:int=Query(50,ge=1,le=200),event_type:str|None=None,db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(AuditLog).where(AuditLog.organization_id==user.organization_id)
    if event_type: q=q.where(AuditLog.event_type==event_type)
    total=db.scalar(select(func.count()).select_from(q.subquery())); items=db.scalars(q.order_by(AuditLog.created_at.desc()).offset((page-1)*page_size).limit(page_size)).all(); return Page(items=jsonable_encoder(items),total=total,page=page,page_size=page_size)
