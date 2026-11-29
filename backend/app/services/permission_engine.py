from fnmatch import fnmatchcase
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Permission, Tool

def matches(pattern: str, value: str | None) -> bool:
    return pattern == '*' or fnmatchcase(value or '', pattern)

def permission_decision(db: Session, organization_id: str, agent_id: str, tool_name: str, action: str, resource: str | None) -> tuple[bool, str]:
    rows = db.execute(select(Permission).join(Tool, Tool.id == Permission.tool_id).where(Permission.organization_id == organization_id, Permission.agent_id == agent_id, (Permission.tool_id == tool_name) | (Tool.name == tool_name))).scalars().all()
    matching = [row for row in rows if matches(row.action_pattern, action) and matches(row.resource_pattern, resource)]
    if any(not row.allowed for row in matching):
        return False, 'Explicit permission deny rule matched'
    if not any(row.allowed for row in matching):
        return False, 'No matching permission; default deny'
    return True, 'Matching tool, action, and resource permission granted'
