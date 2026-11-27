import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/ui/Badge';
import '../../styles/components.css';

export default function MentorDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/mentors/requests')
      .then((r) => setRequests(r.data.requests || []))
      .finally(() => setLoading(false));
  }, []);

  const pending = requests.filter((r) => r.status === 'Pending').length;
  const accepted = requests.filter((r) => r.status === 'Accepted').length;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontWeight: 700, fontSize: 22 }}>Welcome, {user?.name} 👋</h2>
        <p className="text-secondary text-sm">Review and manage mentorship requests from founders.</p>
      </div>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="stat-card"><div className="stat-label">Pending Requests</div><div className="stat-value">{pending}</div><div className="stat-sub">Awaiting your response</div></div>
        <div className="stat-card"><div className="stat-label">Accepted</div><div className="stat-value">{accepted}</div><div className="stat-sub">Active mentorships</div></div>
        <div className="stat-card"><div className="stat-label">Total Requests</div><div className="stat-value">{requests.length}</div><div className="stat-sub">All time</div></div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Requests</span>
          <Link to="/mentor/requests" className="btn btn-ghost btn-sm">View all →</Link>
        </div>
        <div className="card-body" style={{ padding: '8px 0' }}>
          {loading ? (
            <div className="text-muted" style={{ padding: 24, textAlign: 'center' }}>Loading…</div>
          ) : requests.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-state-title">No requests yet</div>
              <div className="empty-state-desc">Requests from founders will appear here.</div>
            </div>
          ) : (
            requests.slice(0, 6).map((r) => (
              <div key={r.req_id} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div className="fw-600 text-sm">{r.founder_name}</div>
                  <div className="text-xs text-muted">{r.startup_name} · {r.industry || 'N/A'}</div>
                </div>
                <Badge label={r.status} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
