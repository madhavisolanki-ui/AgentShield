// Demo-only data boundary. Replace these functions with authenticated API calls when the backend is available.
export const demoMode = true;
export const api = { async listAgents() { return []; }, async createPolicy(policy) { return policy; }, async runAttack(test) { return { ...test, status: 'completed' }; } };
