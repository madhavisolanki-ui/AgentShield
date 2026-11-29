"""Add scenario legitimacy and attack report fields."""
from alembic import op
import sqlalchemy as sa
revision='0005_scenario_reports'; down_revision='0004_attack_engine'; branch_labels=None; depends_on=None
def upgrade():
    op.add_column('attack_scenarios',sa.Column('is_legitimate',sa.Boolean(),nullable=True))
    op.execute("UPDATE attack_scenarios SET is_legitimate = 0 WHERE is_legitimate IS NULL")
def downgrade():
    op.drop_column('attack_scenarios','is_legitimate')
