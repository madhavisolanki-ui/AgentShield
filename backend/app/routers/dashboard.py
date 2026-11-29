from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Agent, ApprovalRequest, AuditLog, ToolCall, User
from app.security.auth import current_user
router=APIRouter(prefix='/dashboard',tags=['Dashboard'])
@router.get('/summary')
def summary(db:Session=Depends(get_db),user:User=Depends(current_user)):
    org=user.organization_id; count=lambda model: db.scalar(select(func.count()).select_from(model).where(model.organization_id==org))
    return {'agents':count(Agent),'tool_calls':count(ToolCall),'audit_events':count(AuditLog),'pending_approvals':db.scalar(select(func.count()).select_from(ApprovalRequest).where(ApprovalRequest.organization_id==org,ApprovalRequest.status=='PENDING'))}
@router.get('/activity')
def activity(db:Session=Depends(get_db),user:User=Depends(current_user)):
    return db.scalars(select(ToolCall).where(ToolCall.organization_id==user.organization_id).order_by(ToolCall.created_at.desc()).limit(50)).all()
