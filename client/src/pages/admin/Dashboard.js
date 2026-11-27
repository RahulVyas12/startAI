import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import '../../styles/components.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then((r) => setStats(r.data.stats))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-muted" style={{ padding: 32 }}>Loading…</div>;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontWeight: 700, fontSize: 22 }}>Administrator Dashboard</h2>
        <p className="text-secondary text-sm">Platform overview and user management.</p>
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        {[
          { label: 'Total Users', value: stats?.total_users ?? 0, icon: '👥', link: '/admin/users' },
          { label: 'Total Startups', value: stats?.total_startups ?? 0, icon: '🚀', link: '/admin/startups' },
          { label: 'AI Reports', value: stats?.total_ai_reports ?? 0, icon: '✨', link: null },
          { label: 'Pending Approvals', value: stats?.pending_approvals ?? 0, icon: '⏳', link: null },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="stat-label">{s.label}</span>
              <span style={{ fontSize: 22 }}>{s.icon}</span>
            </div>
            <div className="stat-value">{s.value}</div>
            {s.link && (
              <Link to={s.link} className="text-xs" style={{ color: 'var(--primary)', marginTop: 8, display: 'block' }}>
                Manage →
              </Link>
            )}
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Quick Actions</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to="/admin/users" className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 10 }}>👥 Manage Users</Link>
            <Link to="/admin/startups" className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 10 }}>🚀 Manage Startups</Link>
            <Link to="/admin/logs" className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 10 }}>📋 View Activity Logs</Link>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Platform Info</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Version', value: '1.0.0' },
                { label: 'Stack', value: 'React + Node.js + PostgreSQL' },
                { label: 'AI Service', value: 'Gemini / OpenAI API' },
                { label: 'Status', value: '✅ Running' },
              ].map((item) => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span className="text-sm text-secondary">{item.label}</span>
                  <span className="text-sm fw-600">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
