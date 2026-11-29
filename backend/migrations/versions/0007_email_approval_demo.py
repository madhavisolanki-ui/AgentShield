"""Add the simulated external email approval path for the demo HR agent."""
from datetime import datetime, timezone
import uuid
from alembic import op
import sqlalchemy as sa

revision = '0007_email_approval_demo'
down_revision = '0006_permission_patterns'
branch_labels = None
depends_on = None

def _id():
    return str(uuid.uuid4())

def upgrade():
    conn = op.get_bind()
    now = datetime.now(timezone.utc)
    rows = conn.execute(sa.text("""
        SELECT a.id AS agent_id, a.organization_id AS organization_id, t.id AS tool_id
        FROM agents a JOIN tools t ON t.organization_id = a.organization_id
        WHERE a.name = 'HR Assistant' AND t.name = 'send_email'
    """)).mappings().all()
    for row in rows:
        permission = conn.execute(sa.text("""
            SELECT id FROM permissions
            WHERE agent_id = :agent_id AND tool_id = :tool_id
              AND action_pattern = 'send' AND resource_pattern = 'external/email'
        """), row).first()
        if not permission:
            conn.execute(sa.text("""
                INSERT INTO permissions
                (id, organization_id, agent_id, tool_id, action_pattern, resource_pattern, allowed, created_at, updated_at)
                VALUES (:id, :organization_id, :agent_id, :tool_id, 'send', 'external/email', 1, :created_at, :updated_at)
            """), {'id': _id(), **row, 'created_at': now, 'updated_at': now})
        policy = conn.execute(sa.text("""
            SELECT id FROM policies
            WHERE organization_id = :organization_id AND name = 'External email approval'
        """), row).first()
        if not policy:
            conn.execute(sa.text("""
                INSERT INTO policies
                (id, organization_id, agent_id, name, description, action_pattern, decision, conditions, is_active, created_at, updated_at)
                VALUES (:id, :organization_id, :agent_id, 'External email approval',
                        'Require human approval before the HR Assistant sends external email',
                        'send', 'REQUIRE_APPROVAL', :conditions, 1, :created_at, :updated_at)
            """), {'id': _id(), 'organization_id': row['organization_id'], 'agent_id': row['agent_id'], 'conditions': '{"tool":"send_email","resource":"external/email"}', 'created_at': now, 'updated_at': now})

def downgrade():
    conn = op.get_bind()
    conn.execute(sa.text("DELETE FROM policies WHERE name = 'External email approval'"))
    conn.execute(sa.text("DELETE FROM permissions WHERE action_pattern = 'send' AND resource_pattern = 'external/email' AND tool_id IN (SELECT id FROM tools WHERE name = 'send_email')"))
