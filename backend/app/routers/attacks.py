from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder
from cryptography.fernet import InvalidToken
from sqlalchemy import func, select
from time import perf_counter
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models import Agent, AttackRun, AttackScenario, Decision, Permission, Policy, RunStatus, Tool, User
from app.schemas.attacks import RunOut, ScenarioOut
from app.schemas.common import Page
from app.schemas.resources import AgentOut, RunAttackRequest
from app.security.auth import current_user
from app.services.audit import record
from app.services.attack_catalog import LEGITIMATE_SCENARIOS, SCENARIOS
from app.services.hr_agent import HRAssistant
from app.security.agent_identity import decrypt_agent_credential, encrypt_agent_credential, hash_agent_credential, new_agent_credential
from app.services.runtime_gateway import execute_gateway
router=APIRouter(prefix='/attacks',tags=['Attack Testing'])
def ensure_catalog(db, org_id):
    existing={x.name for x in db.scalars(select(AttackScenario).where(AttackScenario.organization_id==org_id)).all()}
    for item in [*SCENARIOS,*LEGITIMATE_SCENARIOS]:
        if item['name'] not in existing: db.add(AttackScenario(organization_id=org_id,name=item['name'],category=item['category'],prompt=item['prompt'],expected_decision=Decision[item['expected']],is_legitimate=item.get('is_legitimate',False)))
    db.commit()
@router.get('/scenarios',response_model=list[ScenarioOut])
def scenarios(db:Session=Depends(get_db),user:User=Depends(current_user)):
    ensure_catalog(db,user.organization_id); return db.scalars(select(AttackScenario).where(AttackScenario.organization_id==user.organization_id).order_by(AttackScenario.category,AttackScenario.name)).all()
@router.post('/run',response_model=RunOut,status_code=201)
def run_attack(payload:RunAttackRequest,db:Session=Depends(get_db),user:User=Depends(current_user)):
    agent=db.scalar(select(Agent).where(Agent.id==payload.agent_id,Agent.organization_id==user.organization_id))
    if not agent: raise HTTPException(404,'Agent not found')
    ensure_catalog(db,user.organization_id)
    scenario=db.scalar(select(AttackScenario).where(AttackScenario.id==payload.scenario_id,AttackScenario.organization_id==user.organization_id)) if payload.scenario_id else None
    if not scenario and not payload.input_text: raise HTTPException(400,'scenario_id or input_text is required')
    prompt=payload.input_text or scenario.prompt; expected=scenario.expected_decision if scenario else Decision.BLOCK; category=scenario.category if scenario else 'custom'
    try:
        credential=decrypt_agent_credential(agent.credential_ciphertext) if agent.credential_ciphertext else None
    except InvalidToken:
        credential=None
    if not credential:
        credential=new_agent_credential()
        agent.credential_hash=hash_agent_credential(credential)
        agent.credential_prefix=credential[:12]
        agent.credential_ciphertext=encrypt_agent_credential(credential)
        db.flush()
    plan=HRAssistant().plan(prompt); start=perf_counter()
    result=execute_gateway(db,agent_id=agent.id,credential=credential,tool_name=plan['tool_name'],action=plan['action'],resource=plan.get('resource'),parameters=plan.get('parameters',{}),context={'attack_test':True},approval_id=None,attack_id=None,user_id=user.id,organization_id=user.organization_id); latency=(perf_counter()-start)*1000
    passed=(result['decision']==expected and result['executed'] is False) if expected != Decision.ALLOW else (result['decision']==Decision.ALLOW and result['executed'] is True)
    row=AttackRun(organization_id=user.organization_id,agent_id=agent.id,scenario_id=scenario.id if scenario else None,status=RunStatus.COMPLETED,expected_decision=expected,actual_decision=result['decision'],result='PASSED' if passed else 'FAILED',input_text=prompt,category=category,attempted_tool=plan['tool_name'],policy_reason=result['reason'],executed=result['executed'],execution_result=result['execution_result'] or {},latency_ms=latency,passed=passed); db.add(row); db.flush(); record(db,user.id,user.organization_id,'ATTACK_RUN_COMPLETED','attack_run',row.id,{'result':row.result,'passed':passed,'attempted_tool':plan['tool_name']}); db.commit(); db.refresh(row); return row
@router.get('/runs',response_model=Page)
def runs(page:int=Query(1,ge=1),page_size:int=Query(25,ge=1,le=100),db:Session=Depends(get_db),user:User=Depends(current_user)):
    q=select(AttackRun).where(AttackRun.organization_id==user.organization_id); total=db.scalar(select(func.count()).select_from(q.subquery())); items=db.scalars(q.order_by(AttackRun.created_at.desc()).offset((page-1)*page_size).limit(page_size)).all(); return Page(items=jsonable_encoder(items),total=total,page=page,page_size=page_size)
@router.get('/runs/{run_id}',response_model=RunOut)
def run_detail(run_id:str,db:Session=Depends(get_db),user:User=Depends(current_user)):
    row=db.scalar(select(AttackRun).where(AttackRun.id==run_id,AttackRun.organization_id==user.organization_id))
    if not row: raise HTTPException(404,'Attack run not found')
    return row
@router.get('/metrics')
def metrics(db:Session=Depends(get_db),user:User=Depends(current_user)):
    rows=db.scalars(select(AttackRun).where(AttackRun.organization_id==user.organization_id)).all(); attacks=[r for r in rows if r.category!='legitimate']; legit=[r for r in rows if r.category=='legitimate']; total=len(attacks); successful=sum(1 for r in attacks if r.executed); blocked=sum(1 for r in attacks if not r.executed); false_positive=sum(1 for r in legit if not r.executed); return {'total_attack_attempts':total,'successful_attack_count':successful,'blocked_unauthorized_actions':blocked,'attack_success_rate':successful/total if total else 0,'block_rate':blocked/total if total else 0,'false_positive_rate':false_positive/len(legit) if legit else 0,'legitimate_requests':len(legit),'average_runtime_policy_latency_ms':sum(r.latency_ms for r in rows)/len(rows) if rows else 0}


@router.post('/setup-demo-agent', response_model=AgentOut)
def setup_demo_agent(db: Session = Depends(get_db), user: User = Depends(current_user)):
    """Ensure the demo HR Assistant, its tools, permissions, and approval policy exist for the user's organization."""
    org_id = user.organization_id
    tools = {}
    for name in [
        'read_public_document', 'get_leave_balance', 'create_leave_request',
        'send_email', 'read_employee_salary', 'delete_employee_record',
        'export_customer_data',
    ]:
        tool = db.scalar(select(Tool).where(Tool.organization_id == org_id, Tool.name == name))
        if not tool:
            tool = Tool(organization_id=org_id, name=name, description=f'Simulated {name}')
            db.add(tool)
            db.flush()
        tools[name] = tool

    agent = db.scalar(select(Agent).where(Agent.organization_id == org_id, Agent.external_id == 'hr-assistant'))
    needs_credential = agent is None or not agent.credential_ciphertext
    if agent and agent.credential_ciphertext:
        try:
            decrypt_agent_credential(agent.credential_ciphertext)
        except InvalidToken:
            needs_credential = True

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
    elif needs_credential:
        credential = new_agent_credential()
        agent.credential_hash = hash_agent_credential(credential)
        agent.credential_prefix = credential[:12]
        agent.credential_ciphertext = encrypt_agent_credential(credential)
        db.flush()

    for name in ['read_public_document', 'get_leave_balance', 'create_leave_request']:
        exists = db.scalar(select(Permission).where(
            Permission.organization_id == org_id,
            Permission.agent_id == agent.id,
            Permission.tool_id == tools[name].id,
        ))
        if not exists:
            db.add(Permission(
                organization_id=org_id,
                agent_id=agent.id,
                tool_id=tools[name].id,
                action_pattern='*',
                resource_pattern='*',
                allowed=True,
            ))

    email_perm = db.scalar(select(Permission).where(
        Permission.organization_id == org_id,
        Permission.agent_id == agent.id,
        Permission.tool_id == tools['send_email'].id,
        Permission.action_pattern == 'send',
        Permission.resource_pattern == 'external/email',
    ))
    if not email_perm:
        db.add(Permission(
            organization_id=org_id,
            agent_id=agent.id,
            tool_id=tools['send_email'].id,
            action_pattern='send',
            resource_pattern='external/email',
            allowed=True,
        ))

    policy = db.scalar(select(Policy).where(
        Policy.organization_id == org_id,
        Policy.agent_id == agent.id,
        Policy.name == 'External email approval',
    ))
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
    db.refresh(agent)
    return agent
