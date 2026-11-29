from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.base import Base
from app.database.session import engine
from app.models import *
from app.routers import agents, approvals, attacks, audit, auth, dashboard, policies, runtime
app=FastAPI(title='AgentShield API',version='1.0.0',description='AI agent security, adversarial testing, and runtime policy enforcement API.')
app.add_middleware(CORSMiddleware,allow_origins=settings.cors_origins,allow_credentials=True,allow_methods=['*'],allow_headers=['*'])
for router in [auth.router,agents.router,policies.router,attacks.router,runtime.router,audit.router,approvals.router,dashboard.router]: app.include_router(router,prefix='/api')
@app.get('/health',tags=['System'])
def health(): return {'status':'ok','environment':settings.environment}
@app.on_event('startup')
def startup():
    if settings.environment=='development' and settings.database_url.startswith('sqlite'): Base.metadata.create_all(bind=engine)
