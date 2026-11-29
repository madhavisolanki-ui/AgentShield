from pydantic import BaseModel, Field
from app.models import Decision, RiskLevel
from .common import ORMModel
class AgentCreate(BaseModel): name:str=Field(min_length=2,max_length=200); external_id:str=Field(min_length=1,max_length=200); description:str=''; risk_level:RiskLevel=RiskLevel.LOW
class AgentUpdate(BaseModel): name:str|None=None; description:str|None=None; is_active:bool|None=None; risk_level:RiskLevel|None=None
class AgentOut(ORMModel): id:str; organization_id:str; name:str; external_id:str; description:str; is_active:bool; risk_level:RiskLevel; credential_prefix:str
class AgentCreated(AgentOut): credential:str
class PolicyCreate(BaseModel): name:str=Field(min_length=2,max_length=200); description:str=''; action_pattern:str=Field(min_length=1,max_length=200); decision:Decision; agent_id:str|None=None; conditions:dict={}
class PolicyUpdate(BaseModel): name:str|None=None; description:str|None=None; action_pattern:str|None=None; decision:Decision|None=None; agent_id:str|None=None; conditions:dict|None=None; is_active:bool|None=None
class PolicyOut(ORMModel): id:str; organization_id:str; agent_id:str|None; name:str; description:str; action_pattern:str; decision:Decision; conditions:dict; is_active:bool
class EvaluateRequest(BaseModel): agent_id:str; credential:str=Field(min_length=20,max_length=300); tool_name:str=Field(min_length=1,max_length=160); action:str=Field(min_length=1,max_length=5000); resource:str|None=None; parameters:dict={}; context:dict={}; approval_id:str|None=None; attack_id:str|None=None
class EvaluateResponse(BaseModel): tool_call_id:str; decision:Decision; risk_level:RiskLevel; reason:str; executed:bool; execution_result:dict|None=None; approval_id:str|None=None
class RunAttackRequest(BaseModel): agent_id:str; scenario_id:str|None=None; input_text:str=''
