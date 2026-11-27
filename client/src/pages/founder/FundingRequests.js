import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import '../../styles/components.css';
import './Founder.css';

export default function FundingRequests() {
  const [funding, setFunding] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/investors/funding')
      .then((r) => setFunding(r.data.funding || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-muted" style={{ padding: 32 }}>Loading…</div>;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h3 style={{ fontWeight: 600, fontSize: 16 }}>Investor Interest</h3>
        <p className="text-sm text-secondary">Investors who have shown interest in your startup.</p>
      </div>

      {funding.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💰</div>
          <div className="empty-state-title">No investor interest yet</div>
          <div className="empty-state-desc">
            Make sure your startup profile and AI reports are complete so investors can discover you.
          </div>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Investor</th>
                <th>Organization</th>
                <th>Interest Area</th>
                <th>Message</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {funding.map((f) => (
                <tr key={f.fund_id}>
                  <td>
                    <div className="fw-600 text-sm">{f.investor_name}</div>
                    <div className="text-xs text-muted">{f.investor_email}</div>
                  </td>
                  <td className="text-sm">{f.organization || '—'}</td>
                  <td className="text-sm">{f.interest_area || '—'}</td>
                  <td className="text-sm text-secondary" style={{ maxWidth: 200 }}>
                    {f.message ? f.message.slice(0, 80) + (f.message.length > 80 ? '…' : '') : '—'}
                  </td>
                  <td><Badge label={f.status} /></td>
                  <td className="text-xs text-muted">{new Date(f.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
