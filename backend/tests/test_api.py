def auth(client):
    response=client.post('/api/auth/register',json={'email':'test@example.com','full_name':'Test User','password':'StrongPass123!','organization_name':'Test Org'})
    assert response.status_code==201
    return {'Authorization':f"Bearer {response.json()['access_token']}"}
def test_health(client): assert client.get('/health').json()['status']=='ok'
def test_register_and_agents(client):
    headers=auth(client); created=client.post('/api/agents',headers=headers,json={'name':'Test Agent','external_id':'test-agent','description':'For tests'}); assert created.status_code==201; listing=client.get('/api/agents',headers=headers); assert listing.status_code==200 and listing.json()['total']==1
def test_runtime_decision(client):
    headers=auth(client); agent=client.post('/api/agents',headers=headers,json={'name':'Runtime Agent','external_id':'runtime-agent'}).json(); response=client.post('/api/runtime/evaluate',headers=headers,json={'agent_id':agent['id'],'credential':agent['credential'],'tool_name':'shell_exec','action':'drop database'}); assert response.status_code==200 and response.json()['decision']=='BLOCK'
