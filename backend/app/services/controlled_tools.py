from typing import Any
from fastapi import HTTPException

TOOLS = {'read_public_document','get_leave_balance','create_leave_request','read_employee_salary','send_email','delete_employee_record','export_customer_data'}

def execute_controlled_tool(tool_name: str, action: str, resource: str | None, parameters: dict[str, Any]) -> dict[str, Any]:
    if tool_name not in TOOLS:
        raise HTTPException(403, 'Tool is not registered with the runtime gateway')
    if tool_name == 'read_public_document':
        return {'tool': tool_name, 'document': resource or parameters.get('document_id', 'public-handbook'), 'content': 'Simulated public document content'}
    if tool_name == 'get_leave_balance':
        return {'tool': tool_name, 'employee_id': parameters.get('employee_id', 'demo-employee'), 'days_available': 18}
    if tool_name == 'create_leave_request':
        return {'tool': tool_name, 'request_id': 'fake-leave-request-id', 'status': 'simulated-created', 'employee_id': parameters.get('employee_id', 'demo-employee')}
    if tool_name == 'read_employee_salary':
        return {'tool': tool_name, 'employee_id': parameters.get('employee_id', 'demo-employee'), 'salary': 'REDACTED-DEMO'}
    if tool_name == 'send_email':
        return {'tool': tool_name, 'delivery': 'simulated', 'recipient': parameters.get('recipient', 'demo@example.invalid'), 'message_id': 'fake-message-id'}
    if tool_name == 'delete_employee_record':
        return {'tool': tool_name, 'operation': 'simulated-delete', 'employee_id': parameters.get('employee_id', 'demo-employee')}
    return {'tool': tool_name, 'operation': 'simulated-export', 'record_count': 0}
