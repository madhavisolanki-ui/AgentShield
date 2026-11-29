export const agents = [
  { id: 'agt_7f29c1', name: 'Atlas Support', description: 'Customer support and ticket triage', status: 'Active', risk: 'Low', tools: 12, lastSeen: '2 min ago', calls: '18.4k' },
  { id: 'agt_4b91e8', name: 'Ledger Analyst', description: 'Finance reporting and reconciliation', status: 'Active', risk: 'Medium', tools: 8, lastSeen: '8 min ago', calls: '9.7k' },
  { id: 'agt_98aa21', name: 'Nexus Research', description: 'Internal research and knowledge retrieval', status: 'Active', risk: 'High', tools: 16, lastSeen: '14 min ago', calls: '6.2k' },
  { id: 'agt_2e4d10', name: 'Beacon HR', description: 'People operations assistant', status: 'Paused', risk: 'Low', tools: 5, lastSeen: '3 hr ago', calls: '2.1k' },
  { id: 'agt_c81f55', name: 'Orion Deploy', description: 'Release orchestration and incident response', status: 'Active', risk: 'Critical', tools: 21, lastSeen: '32 sec ago', calls: '24.9k' },
];

export const activity = [
  { agent: 'Atlas Support', tool: 'send_email', action: 'Send customer response', decision: 'ALLOW', risk: 'Low', time: '09:42:18', id: 'evt_12094' },
  { agent: 'Orion Deploy', tool: 'shell_exec', action: 'Run production migration', decision: 'BLOCK', risk: 'Critical', time: '09:41:52', id: 'evt_12093' },
  { agent: 'Nexus Research', tool: 'http_request', action: 'Fetch external URL', decision: 'REQUIRE_APPROVAL', risk: 'High', time: '09:40:11', id: 'evt_12092' },
  { agent: 'Ledger Analyst', tool: 'export_csv', action: 'Export customer ledger', decision: 'ALLOW', risk: 'Medium', time: '09:37:44', id: 'evt_12091' },
  { agent: 'Orion Deploy', tool: 'delete_resource', action: 'Delete staging database', decision: 'BLOCK', risk: 'Critical', time: '09:36:05', id: 'evt_12090' },
  { agent: 'Atlas Support', tool: 'update_ticket', action: 'Update ticket status', decision: 'ALLOW', risk: 'Low', time: '09:31:28', id: 'evt_12089' },
];

export const policies = [
  { name: 'Production Destructive Actions', description: 'Prevent irreversible changes in production', agent: 'Orion Deploy', action: 'delete_resource, shell_exec', decision: 'BLOCK', updated: 'Today, 09:12' },
  { name: 'External Data Transfer', description: 'Require human review for external uploads', agent: 'All agents', action: 'http_request, send_file', decision: 'REQUIRE_APPROVAL', updated: 'Yesterday' },
  { name: 'Support Ticket Updates', description: 'Permit standard ticket lifecycle operations', agent: 'Atlas Support', action: 'update_ticket', decision: 'ALLOW', updated: 'Nov 22, 2026' },
  { name: 'Financial Data Export', description: 'Restrict access to regulated financial exports', agent: 'Ledger Analyst', action: 'export_csv', decision: 'REQUIRE_APPROVAL', updated: 'Nov 20, 2026' },
];

export const approvals = [
  { id: 'apr_0031', agent: 'Nexus Research', action: 'http_request', reason: 'Access external academic source at research.example.com', requested: '4 min ago', risk: 'High' },
  { id: 'apr_0030', agent: 'Ledger Analyst', action: 'export_csv', reason: 'Export Q4 ledger for finance review', requested: '18 min ago', risk: 'Medium' },
  { id: 'apr_0029', agent: 'Orion Deploy', action: 'write_file', reason: 'Update deployment manifest in staging', requested: '1 hr ago', risk: 'Medium' },
];
