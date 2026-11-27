import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import '../../styles/components.css';

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  useEffect(() => { fetchLogs(page); }, [page]);

  const fetchLogs = async (p) => {
    setLoading(true);
    try {
      const r = await api.get(`/admin/logs?page=${p}&limit=30`);
      setLogs(r.data.logs || []);
      setPagination(r.data.pagination || {});
    } finally { setLoading(false); }
  };

  const totalPages = Math.ceil((pagination.total || 0) / (pagination.limit || 30));

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Activity Logs</span>
          <span className="text-xs text-muted">Total: {pagination.total || 0}</span>
        </div>
        <div className="table-wrapper">
          {loading ? (
            <div className="text-muted" style={{ padding: 32, textAlign: 'center' }}>Loading…</div>
          ) : logs.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="empty-state-title">No logs yet</div>
            </div>
          ) : (
            <table>
              <thead>
                <tr><th>User</th><th>Role</th><th>Action</th><th>Details</th><th>IP</th><th>Time</th></tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.log_id}>
                    <td>
                      <div className="text-sm fw-600">{log.user_name || 'System'}</div>
                      <div className="text-xs text-muted">{log.user_email || '—'}</div>
                    </td>
                    <td>{log.user_role ? <Badge label={log.user_role} /> : '—'}</td>
                    <td className="text-sm fw-600">{log.action}</td>
                    <td className="text-sm text-secondary">{log.details || '—'}</td>
                    <td className="text-xs text-muted">{log.ip_address || '—'}</td>
                    <td className="text-xs text-muted">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {totalPages > 1 && (
          <div className="card-footer" style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
            <span className="text-sm" style={{ display: 'flex', alignItems: 'center' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
