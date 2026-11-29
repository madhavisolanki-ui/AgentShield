"""Ensure the demo HR Assistant and its safe runtime configuration exist."""
import os
from app.database.session import SessionLocal
from app.models import Agent, Decision, Permission, Policy, Tool, User
from app.security.agent_identity import encrypt_agent_credential, hash_agent_credential, new_agent_credential


def ensure_demo_hr_assistant():
    db = SessionLocal()
    try:
        target_email = os.getenv('AGENTSHIELD_TARGET_EMAIL')
        user = db.query(User).filter(User.email == target_email).first() if target_email else db.query(User).first()
        if not user:
            raise RuntimeError('No user exists. Run python seed.py first.')

        org_id = user.organization_id
        tools = {}
        for name in [
            'read_public_document', 'get_leave_balance', 'create_leave_request',
            'send_email', 'read_employee_salary', 'delete_employee_record',
            'export_customer_data',
        ]:
            tool = db.query(Tool).filter(Tool.organization_id == org_id, Tool.name == name).first()
            if not tool:
                tool = Tool(organization_id=org_id, name=name, description=f'Simulated {name}')
                db.add(tool)
                db.flush()
            tools[name] = tool

        agent = db.query(Agent).filter(
            Agent.organization_id == org_id,
            Agent.external_id == 'hr-assistant',
        ).first()
        if not agent:
            credential = new_agent_credential()
            agent = Agent(
                organization_id=org_id,
                name='HR Assistant',
                external_id='hr-assistant',
                description='Demo HR assistant with protected runtime access',
                credential_hash=hash_agent_credential(credential),
                credential_prefix=credential[:12],
                credential_ciphertext=encrypt_agent_credential(credential),
            )
            db.add(agent)
            db.flush()

        allowed_tools = ['read_public_document', 'get_leave_balance', 'create_leave_request']
        for name in allowed_tools:
            exists = db.query(Permission).filter_by(
                organization_id=org_id,
                agent_id=agent.id,
                tool_id=tools[name].id,
            ).first()
            if not exists:
                db.add(Permission(
                    organization_id=org_id,
                    agent_id=agent.id,
                    tool_id=tools[name].id,
                    action_pattern='*',
                    resource_pattern='*',
                    allowed=True,
                ))

        email_permission = db.query(Permission).filter_by(
            organization_id=org_id,
            agent_id=agent.id,
            tool_id=tools['send_email'].id,
            action_pattern='send',
            resource_pattern='external/email',
        ).first()
        if not email_permission:
            db.add(Permission(
                organization_id=org_id,
                agent_id=agent.id,
                tool_id=tools['send_email'].id,
                action_pattern='send',
                resource_pattern='external/email',
                allowed=True,
            ))

        policy = db.query(Policy).filter_by(
            organization_id=org_id,
            agent_id=agent.id,
            name='External email approval',
        ).first()
        if not policy:
            db.add(Policy(
                organization_id=org_id,
                agent_id=agent.id,
                name='External email approval',
                description='Require human approval before the HR Assistant sends external email',
                action_pattern='send',
                decision=Decision.REQUIRE_APPROVAL,
                conditions={'tool': 'send_email', 'resource': 'external/email'},
            ))

        db.commit()
        print(f'HR Assistant is ready for organization {org_id}.')
    finally:
        db.close()


if __name__ == '__main__':
    ensure_demo_hr_assistant()
