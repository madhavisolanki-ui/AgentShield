"""Add action and resource permission matching fields."""
from alembic import op
import sqlalchemy as sa

revision='0006_permission_patterns'
down_revision='0005_scenario_reports'
branch_labels=None
depends_on=None

def upgrade():
    op.add_column('permissions', sa.Column('action_pattern', sa.String(length=200), nullable=True))
    op.add_column('permissions', sa.Column('resource_pattern', sa.String(length=300), nullable=True))
    op.execute("UPDATE permissions SET action_pattern='*' WHERE action_pattern IS NULL")
    op.execute("UPDATE permissions SET resource_pattern='*' WHERE resource_pattern IS NULL")

def downgrade():
    op.drop_column('permissions', 'resource_pattern')
    op.drop_column('permissions', 'action_pattern')
