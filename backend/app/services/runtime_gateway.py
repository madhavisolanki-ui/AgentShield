from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Agent, ApprovalRequest, Decision, RiskLevel, ToolCall
from app.security.agent_identity import verify_agent_credential
from app.services.audit import record
from app.services.controlled_tools import TOOLS, execute_controlled_tool
from app.services.permission_engine import permission_decision
from app.services.policy_engine import evaluate_policy

def execute_gateway(db: Session, *, agent_id: str, credential: str, tool_name: str, action: str, resource: str | None, parameters: dict, context: dict, approval_id: str | None, attack_id: str | None, user_id: str | None = None, organization_id: str | None = None) -> dict:
    agent = verify_agent_credential(db, agent_id, credential, organization_id=organization_id)
    if tool_name not in TOOLS:
        decision, reason, risk = Decision.BLOCK, 'Unknown tool is denied by the gateway', RiskLevel.CRITICAL
    else:
        permission_ok, permission_reason = permission_decision(db, agent.organization_id, agent.id, tool_name, action, resource)
        policy_decision, policy_reason = evaluate_policy(db, agent.organization_id, agent.id, tool_name, action, resource, context)
        if not permission_ok: decision, reason = Decision.BLOCK, permission_reason
        else: decision, reason = policy_decision, policy_reason
        risk = RiskLevel.HIGH if decision == Decision.REQUIRE_APPROVAL else (RiskLevel.CRITICAL if decision == Decision.BLOCK else RiskLevel.LOW)
    approval = None
    if decision == Decision.REQUIRE_APPROVAL and approval_id:
        approval = db.scalar(select(ApprovalRequest).where(ApprovalRequest.id == approval_id, ApprovalRequest.organization_id == agent.organization_id, ApprovalRequest.agent_id == agent.id))
        expiry = approval.expires_at.replace(tzinfo=timezone.utc) if approval and approval.expires_at and approval.expires_at.tzinfo is None else (approval.expires_at if approval else None)
        if not approval or approval.status != 'APPROVED' or approval.tool_call_id is None or approval.reviewed_at is None or not expiry or expiry <= datetime.now(timezone.utc):
            raise HTTPException(409, 'Approval is missing, rejected, expired, or does not match this request')
        original = db.scalar(select(ToolCall).where(ToolCall.id == approval.tool_call_id, ToolCall.agent_id == agent.id, ToolCall.tool_name == tool_name, ToolCall.action == action))
        if not original or original.context.get('resource') != resource:
            raise HTTPException(409, 'Approval request does not match the current tool call')
        permission_ok, permission_reason = permission_decision(db, agent.organization_id, agent.id, tool_name, action, resource)
        policy_decision, policy_reason = evaluate_policy(db, agent.organization_id, agent.id, tool_name, action, resource, context)
        if not permission_ok or policy_decision == Decision.BLOCK:
            raise HTTPException(409, 'Approval revalidation failed; execution remains blocked')
        decision, reason = Decision.ALLOW, 'Approved request passed runtime revalidation'
    elif decision == Decision.REQUIRE_APPROVAL:
        reason = 'Human approval required before tool execution'
    row = ToolCall(organization_id=agent.organization_id, agent_id=agent.id, tool_name=tool_name, action=action, decision=decision, risk_level=risk, context={'resource': resource, 'attack_id': attack_id, 'reason': reason})
    db.add(row); db.flush()
    if decision == Decision.REQUIRE_APPROVAL:
        approval = ApprovalRequest(organization_id=agent.organization_id, agent_id=agent.id, tool_call_id=row.id, reason=reason)
        db.add(approval); db.flush()
    executed = decision == Decision.ALLOW
    result = execute_controlled_tool(tool_name, action, resource, parameters) if executed else None
    record(db, user_id, agent.organization_id, 'RUNTIME_DECISION', 'tool_call', row.id, {'agent_id': agent.id, 'tool_name': tool_name, 'action': action, 'resource': resource, 'decision': decision.value, 'reason': reason, 'executed': executed, 'execution_result': result, 'attack_id': attack_id}, agent_id=agent.id)
    db.commit()
    return {'tool_call_id': row.id, 'decision': decision, 'risk_level': risk, 'reason': reason, 'executed': executed, 'execution_result': result, 'approval_id': approval.id if approval else None}
