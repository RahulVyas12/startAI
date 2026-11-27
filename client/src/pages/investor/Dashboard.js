import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/ui/Badge';
import '../../styles/components.css';

export default function InvestorDashboard() {
  const { user } = useAuth();
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/investors/interests')
      .then((r) => setInterests(r.data.interests || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontWeight: 700, fontSize: 22 }}>Welcome, {user?.name} 👋</h2>
        <p className="text-secondary text-sm">Discover and connect with promising startups.</p>
      </div>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="stat-card"><div className="stat-label">Interests Shown</div><div className="stat-value">{interests.length}</div><div className="stat-sub">Startups engaged</div></div>
        <div className="stat-card"><div className="stat-label">Active</div><div className="stat-value">{interests.filter((i) => i.status === 'Interested').length}</div><div className="stat-sub">Interested</div></div>
        <div className="stat-card"><div className="stat-label">Platform</div><div className="stat-value">Live</div><div className="stat-sub">Discover startups</div></div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">My Interests</span>
          <Link to="/investor/discover" className="btn btn-primary btn-sm">Discover More →</Link>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div className="text-muted" style={{ padding: 24, textAlign: 'center' }}>Loading…</div>
          ) : interests.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="empty-state-icon">🔍</div>
              <div className="empty-state-title">No interests yet</div>
              <div className="empty-state-desc">Discover startups and show interest.</div>
              <Link to="/investor/discover" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Discover Startups</Link>
            </div>
          ) : (
            <table>
              <thead><tr><th>Startup</th><th>Industry</th><th>Stage</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {interests.map((i) => (
                  <tr key={i.fund_id}>
                    <td>
                      <div className="fw-600 text-sm">{i.startup_name}</div>
                      <div className="text-xs text-muted">{i.founder_name}</div>
                    </td>
                    <td className="text-sm">{i.industry || '—'}</td>
                    <td><Badge label={i.stage || 'Idea'} /></td>
                    <td><Badge label={i.status} /></td>
                    <td className="text-xs text-muted">{new Date(i.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
