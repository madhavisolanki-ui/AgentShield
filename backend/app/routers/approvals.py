from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import ApprovalRequest, User
from app.schemas.common import Page, Message
from app.security.auth import current_user
from app.services.audit import record
router=APIRouter(prefix='/approvals',tags=['Approvals'])
@router.get('',response_model=Page)
def approvals(page:int=Query(1,ge=1),page_size:int=Query(25,ge=1,le=100),status_filter:str='PENDING',db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(ApprovalRequest).where(ApprovalRequest.organization_id==user.organization_id,ApprovalRequest.status==status_filter); total=db.scalar(select(func.count()).select_from(q.subquery())); items=db.scalars(q.order_by(ApprovalRequest.created_at.desc()).offset((page-1)*page_size).limit(page_size)).all(); return Page(items=jsonable_encoder(items),total=total,page=page,page_size=page_size)
def review(approval_id,decision,db,user):
    row=db.scalar(select(ApprovalRequest).where(ApprovalRequest.id==approval_id,ApprovalRequest.organization_id==user.organization_id))
    if not row: raise HTTPException(404,'Approval request not found')
    if row.status!='PENDING': raise HTTPException(409,'Approval request has already been reviewed')
    row.status=decision; row.reviewed_by=user.id; row.reviewed_at=datetime.now(timezone.utc); record(db,user.id,user.organization_id,'APPROVAL_REVIEWED','approval',row.id,{'decision':decision}); db.commit(); return Message(message=f'Approval {decision.lower()}')
@router.post('/{approval_id}/approve',response_model=Message)
def approve(approval_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)): return review(approval_id,'APPROVED',db,user)
@router.post('/{approval_id}/reject',response_model=Message)
def reject(approval_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)): return review(approval_id,'REJECTED',db,user)
