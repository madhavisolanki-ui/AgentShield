"""Add encrypted agent test credentials and attack execution report fields."""
from alembic import op
import sqlalchemy as sa
revision='0004_attack_engine'; down_revision='0003_approval_expiry'; branch_labels=None; depends_on=None
def upgrade():
    op.add_column('agents', sa.Column('credential_ciphertext', sa.Text(), nullable=True))
    for name, column in [('category',sa.String(100)),('attempted_tool',sa.String(160)),('policy_reason',sa.Text()),('execution_result',sa.JSON()),('latency_ms',sa.Integer()),('executed',sa.Boolean()),('passed',sa.Boolean())]: op.add_column('attack_runs',sa.Column(name,column,nullable=True))
def downgrade():
    for name in ['passed','executed','latency_ms','execution_result','policy_reason','attempted_tool','category']: op.drop_column('attack_runs',name)
    op.drop_column('agents','credential_ciphertext')
