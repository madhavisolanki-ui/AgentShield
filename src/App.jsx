import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import Dashboard from './pages/Dashboard';
import Agents from './pages/Agents';
import Policies from './pages/Policies';
import AttackLab from './pages/AttackLab';
import Runtime from './pages/Runtime';
import Audit from './pages/Audit';
import Approvals from './pages/Approvals';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  const protectedRoutes = (
    <ProtectedRoute>
      <AppLayout>
        <Routes>
          <Route path="/app/overview" element={<Dashboard />} />
          <Route path="/app/agents" element={<Agents />} />
          <Route path="/app/agents/:id" element={<Agents detail />} />
          <Route path="/app/policies" element={<Policies />} />
          <Route path="/app/attack-lab" element={<AttackLab />} />
          <Route path="/app/runtime" element={<Runtime />} />
          <Route path="/app/audit-logs" element={<Audit />} />
          <Route path="/app/approvals" element={<Approvals />} />
          <Route path="/app/settings" element={<Settings />} />
          <Route path="/" element={<Navigate to="/app/overview" replace />} />
          <Route path="/agents" element={<Navigate to="/app/agents" replace />} />
          <Route path="/agents/:id" element={<Navigate to="/app/agents" replace />} />
          <Route path="/policies" element={<Navigate to="/app/policies" replace />} />
          <Route path="/attack-lab" element={<Navigate to="/app/attack-lab" replace />} />
          <Route path="/runtime" element={<Navigate to="/app/runtime" replace />} />
          <Route path="/audit" element={<Navigate to="/app/audit-logs" replace />} />
          <Route path="/approvals" element={<Navigate to="/app/approvals" replace />} />
          <Route path="/settings" element={<Navigate to="/app/settings" replace />} />
          <Route path="*" element={<Navigate to="/app/overview" replace />} />
        </Routes>
      </AppLayout>
    </ProtectedRoute>
  );

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/auth" element={<Navigate to="/login" replace />} />
      <Route path="*" element={protectedRoutes} />
    </Routes>
  );
}
