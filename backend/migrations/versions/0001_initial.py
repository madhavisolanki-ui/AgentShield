"""Initial AgentShield schema."""
from alembic import op
from app.database.base import Base
from app.database.session import engine
from app.models import *
revision='0001_initial'; down_revision=None; branch_labels=None; depends_on=None
def upgrade():
    Base.metadata.create_all(bind=op.get_bind())
def downgrade():
    Base.metadata.drop_all(bind=op.get_bind())
