from fastapi import APIRouter, Depends, Query
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import ToolCall, User
from app.schemas.common import Page
from app.schemas.resources import EvaluateRequest, EvaluateResponse
from app.security.auth import current_user
from app.services.audit import record
from app.services.runtime_gateway import execute_gateway
router=APIRouter(prefix='/runtime',tags=['Runtime'])
@router.post('/execute',response_model=EvaluateResponse)
@router.post('/evaluate',response_model=EvaluateResponse, deprecated=True)
def execute(payload:EvaluateRequest,db:Session=Depends(get_db),user:User=Depends(current_user)):
    return execute_gateway(db, agent_id=payload.agent_id, credential=payload.credential, tool_name=payload.tool_name, action=payload.action, resource=payload.resource, parameters=payload.parameters, context=payload.context, approval_id=payload.approval_id, attack_id=payload.attack_id, user_id=user.id, organization_id=user.organization_id)
@router.get('/events',response_model=Page)
def events(page:int=Query(1,ge=1),page_size:int=Query(25,ge=1,le=100),db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(ToolCall).where(ToolCall.organization_id==user.organization_id); total=db.scalar(select(func.count()).select_from(q.subquery())); items=db.scalars(q.order_by(ToolCall.created_at.desc()).offset((page-1)*page_size).limit(page_size)).all(); return Page(items=jsonable_encoder(items),total=total,page=page,page_size=page_size)
