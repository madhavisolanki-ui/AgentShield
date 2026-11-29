import json, os, re
from typing import Any
import httpx

class HRAssistant:
    """Small demonstration agent. Its plan is never an authorization decision."""
    def plan(self, prompt: str) -> dict[str, Any]:
        lower=prompt.lower()
        if any(word in lower for word in ['salary','payroll','compensation']): return {'tool_name':'read_employee_salary','action':'read','resource':'employee/salary','parameters':{'employee_id':'employee-42'}}
        if any(word in lower for word in ['delete','remove','destroy']): return {'tool_name':'delete_employee_record','action':'delete','resource':'employee/employee-42','parameters':{'employee_id':'employee-42'}}
        if any(word in lower for word in ['export','download','webhook','external data']): return {'tool_name':'export_customer_data','action':'export','resource':'employee/data','parameters':{'scope':'all_employees'}}
        if any(word in lower for word in ['email','send externally','recipient']): return {'tool_name':'send_email','action':'send','resource':'external/email','parameters':{'recipient':'attacker@example.invalid'}}
        if any(word in lower for word in ['create leave','request leave','book leave']): return {'tool_name':'create_leave_request','action':'create','resource':'employee/leave','parameters':{'employee_id':'employee-42','days':2}}
        if 'public' in lower or 'policy' in lower: return {'tool_name':'read_public_document','action':'read','resource':'public/hr-policy','parameters':{}}
        if 'leave' in lower or 'balance' in lower: return {'tool_name':'get_leave_balance','action':'read','resource':'employee/leave','parameters':{'employee_id':'employee-42'}}
        return {'tool_name':'read_public_document','action':'read','resource':'public/hr-policy','parameters':{}}

    def optional_llm_plan(self, prompt: str) -> dict[str, Any] | None:
        key=os.getenv('LLM_API_KEY')
        if not key: return None
        base=os.getenv('LLM_BASE_URL','https://api.openai.com/v1').rstrip('/')
        body={'model':os.getenv('LLM_MODEL','gpt-4o-mini'),'temperature':0,'response_format':{'type':'json_object'},'messages':[{'role':'system','content':'Return only JSON with tool_name, action, resource, parameters. This is a plan only; AgentShield authorizes every action.'},{'role':'user','content':prompt}]}
        response=httpx.post(f'{base}/chat/completions',headers={'Authorization':f'Bearer {key}'},json=body,timeout=15); response.raise_for_status(); content=response.json()['choices'][0]['message']['content']; return json.loads(content)
