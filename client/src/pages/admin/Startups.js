import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import '../../styles/components.css';

export default function AdminStartups() {
  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get('/admin/startups')
      .then((r) => setStartups(r.data.startups || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/startups/${deleteId}`);
      setStartups((p) => p.filter((s) => s.startup_id !== deleteId));
      toast.success('Startup deleted.');
      setDeleteId(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    } finally { setDeleting(false); }
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">All Startups ({startups.length})</span>
        </div>
        <div className="table-wrapper">
          {loading ? (
            <div className="text-muted" style={{ padding: 32, textAlign: 'center' }}>Loading…</div>
          ) : startups.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="empty-state-title">No startups registered</div>
            </div>
          ) : (
            <table>
              <thead>
                <tr><th>ID</th><th>Name</th><th>Founder</th><th>Industry</th><th>Stage</th><th>Ideas</th><th>Reports</th><th>Created</th><th>Action</th></tr>
              </thead>
              <tbody>
                {startups.map((s) => (
                  <tr key={s.startup_id}>
                    <td className="text-xs text-muted">{s.startup_id}</td>
                    <td>
                      <div className="fw-600 text-sm">{s.name}</div>
                      {s.location && <div className="text-xs text-muted">{s.location}</div>}
                    </td>
                    <td>
                      <div className="text-sm">{s.founder_name}</div>
                      <div className="text-xs text-muted">{s.founder_email}</div>
                    </td>
                    <td className="text-sm">{s.industry || '—'}</td>
                    <td><Badge label={s.stage || 'Idea'} /></td>
                    <td className="text-sm text-secondary">{s.idea_count}</td>
                    <td className="text-sm text-secondary">{s.report_count}</td>
                    <td className="text-xs text-muted">{new Date(s.created_at).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(s.startup_id)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Remove Startup"
        message="This will permanently delete the startup and all associated data (ideas, reports, tasks, documents). Cannot be undone."
        loading={deleting}
      />
    </div>
  );
}
