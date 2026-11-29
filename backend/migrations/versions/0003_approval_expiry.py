"""Add approval expiry timestamp."""
from alembic import op
import sqlalchemy as sa
from datetime import datetime, timezone
revision='0003_approval_expiry'; down_revision='0002_runtime_enforcement'; branch_labels=None; depends_on=None
def upgrade():
    op.add_column('approval_requests', sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True))
    op.execute("UPDATE approval_requests SET expires_at = CURRENT_TIMESTAMP WHERE expires_at IS NULL")
def downgrade(): op.drop_column('approval_requests','expires_at')
