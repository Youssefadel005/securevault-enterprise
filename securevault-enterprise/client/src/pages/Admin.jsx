import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import SectionHeader from '../components/SectionHeader';
import MetricCard from '../components/MetricCard';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);

  const load = async () => {
    const [u, l] = await Promise.all([
      apiFetch('/api/admin/users'),
      apiFetch('/api/admin/audit-logs'),
    ]);
    setUsers(u.users);
    setLogs(l.logs);
  };

  useEffect(() => { load(); }, []);

  const updateRole = async (id, role) => {
    await apiFetch(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    await load();
  };

  return (
    <div className="page-grid admin-grid">
      <section className="card">
        <SectionHeader
          eyebrow="Administration"
          title="User management"
          description="Update user roles and control access across the system."
        />

        <div className="metric-grid" style={{ marginBottom: '1rem' }}>
          <MetricCard label="Users" value={users.length} hint="Accounts in the system" />
          <MetricCard label="Logs" value={logs.length} hint="Tracked security events" />
          <MetricCard label="Roles" value="3" hint="Admin, manager, user" />
          <MetricCard label="Audit" value="On" hint="Administrative actions logged" />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`pill ${u.role === 'admin' ? 'warn' : u.role === 'manager' ? 'info' : 'soft'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <select value={u.role} onChange={(e) => updateRole(u.id, e.target.value)}>
                      <option value="user">user</option>
                      <option value="manager">manager</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <SectionHeader
          eyebrow="Security audit"
          title="Audit logs"
          description="Recent administrative and security events."
        />

        <div className="table-wrap logs">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.action}</td>
                  <td>{log.actor_name || 'system'}</td>
                  <td>{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
