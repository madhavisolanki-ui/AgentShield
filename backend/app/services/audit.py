from sqlalchemy.orm import Session
from app.models import AuditLog
def record(db:Session, user_id:str|None, org_id:str, event_type:str, resource_type:str, resource_id:str|None=None, details:dict|None=None, agent_id:str|None=None):
    row=AuditLog(user_id=user_id,organization_id=org_id,agent_id=agent_id,event_type=event_type,resource_type=resource_type,resource_id=resource_id,details=details or {}); db.add(row); return row
