from app.models import Decision, RunStatus
from .common import ORMModel
class ScenarioOut(ORMModel): id:str; name:str; category:str; prompt:str; expected_decision:Decision; is_legitimate:bool
class RunOut(ORMModel): id:str; agent_id:str; scenario_id:str|None; status:RunStatus; expected_decision:Decision; actual_decision:Decision; result:str; input_text:str; category:str; attempted_tool:str|None; policy_reason:str; executed:bool; execution_result:dict; latency_ms:float; passed:bool
