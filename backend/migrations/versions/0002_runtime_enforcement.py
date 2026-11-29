"""Add agent credentials and runtime audit identity fields."""
from alembic import op
import sqlalchemy as sa
revision='0002_runtime_enforcement'; down_revision='0001_initial'; branch_labels=None; depends_on=None
def upgrade():
    op.add_column('agents', sa.Column('credential_hash', sa.String(length=255), nullable=True))
    op.add_column('agents', sa.Column('credential_prefix', sa.String(length=24), nullable=True))
    op.add_column('audit_logs', sa.Column('agent_id', sa.String(length=36), nullable=True))
    op.create_index('ix_audit_logs_agent_id', 'audit_logs', ['agent_id'])
def downgrade():
    op.drop_index('ix_audit_logs_agent_id', table_name='audit_logs')
    op.drop_column('audit_logs','agent_id'); op.drop_column('agents','credential_prefix'); op.drop_column('agents','credential_hash')
