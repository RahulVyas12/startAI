import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import '../../styles/components.css';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', role: '' });
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.role) params.append('role', filters.role);
      const r = await api.get(`/admin/users?${params.toString()}&limit=100`);
      setUsers(r.data.users || []);
    } finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/users/${deleteId}`);
      setUsers((p) => p.filter((u) => u.user_id !== deleteId));
      toast.success('User deleted.');
      setDeleteId(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    } finally { setDeleting(false); }
  };

  return (
    <div>
      {/* Filters */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Search</label>
              <input type="text" className="form-control" placeholder="Name or email…" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-control" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}>
                <option value="">All Roles</option>
                {['Founder', 'Mentor', 'Investor', 'Admin'].map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Registered Users ({users.length})</span>
        </div>
        <div className="table-wrapper">
          {loading ? (
            <div className="text-muted" style={{ padding: 32, textAlign: 'center' }}>Loading…</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Extra Info</th><th>Joined</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td className="text-xs text-muted">{u.user_id}</td>
                    <td className="fw-600 text-sm">{u.name}</td>
                    <td className="text-sm text-secondary">{u.email}</td>
                    <td><Badge label={u.role} /></td>
                    <td className="text-sm text-secondary">{u.extra_info || '—'}</td>
                    <td className="text-xs text-muted">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      {u.role !== 'Admin' && (
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(u.user_id)}>Remove</button>
                      )}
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
        title="Remove User"
        message="This will permanently delete the user and all their data. This cannot be undone."
        loading={deleting}
      />
    </div>
  );
}
