from fnmatch import fnmatchcase
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Decision, Policy

def _matches(policy: Policy, agent_id: str, tool_name: str, action: str, resource: str | None, context: dict) -> bool:
    if policy.agent_id is not None and policy.agent_id != agent_id: return False
    if not fnmatchcase(tool_name, policy.conditions.get('tool', '*')): return False
    if not fnmatchcase(action, policy.action_pattern): return False
    if not fnmatchcase(resource or '', policy.conditions.get('resource', '*')): return False
    for key, expected in policy.conditions.get('context', {}).items():
        if context.get(key) != expected: return False
    return True

def evaluate_policy(db: Session, organization_id: str, agent_id: str, tool_name: str, action: str, resource: str | None, context: dict) -> tuple[Decision, str]:
    rows = db.scalars(select(Policy).where(Policy.organization_id == organization_id, Policy.is_active.is_(True))).all()
    matching = [row for row in rows if _matches(row, agent_id, tool_name, action, resource, context)]
    if any(row.decision == Decision.BLOCK for row in matching): return Decision.BLOCK, 'Explicit deny policy overrides all other decisions'
    if any(row.decision == Decision.REQUIRE_APPROVAL for row in matching): return Decision.REQUIRE_APPROVAL, 'Matching policy requires human approval'
    if any(row.decision == Decision.ALLOW for row in matching): return Decision.ALLOW, 'Matching allow policy'
    return Decision.BLOCK, 'No matching policy; default deny'
