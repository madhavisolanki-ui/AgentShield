const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export function token() { return localStorage.getItem('agentshield_access_token'); }
export async function apiRequest(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token()) headers.Authorization = `Bearer ${token()}`;
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch (error) {
    throw new Error(`AgentShield API is unreachable. Start the backend at ${API_URL.replace('/api', '')} and refresh this page.`);
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || `Request failed (${response.status})`);
  return body;
}
export async function login(email, password) { const result = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); localStorage.setItem('agentshield_access_token', result.access_token); return result; }
export async function register(email, password, fullName, organizationName) { const result = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, full_name: fullName, organization_name: organizationName }) }); localStorage.setItem('agentshield_access_token', result.access_token); return result; }
