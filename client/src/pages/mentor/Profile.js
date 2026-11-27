import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import '../../styles/components.css';

export default function MentorProfile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ expertise: '', bio: '' });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    api.get('/mentors/profile')
      .then((r) => { if (r.data.profile) setForm({ expertise: r.data.profile.expertise || '', bio: r.data.profile.bio || '' }); })
      .finally(() => setFetching(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/mentors/profile', form);
      toast.success('Profile updated.');
    } catch { toast.error('Save failed.'); }
    finally { setLoading(false); }
  };

  if (fetching) return <div className="text-muted" style={{ padding: 32 }}>Loading…</div>;

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="card">
        <div className="card-header"><span className="card-title">👤 Mentor Profile</span></div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700 }}>
              {user?.name?.charAt(0)}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{user?.name}</div>
              <div className="text-sm text-secondary">{user?.email}</div>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">Area of Expertise</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Product Management, FinTech, Marketing"
                value={form.expertise}
                onChange={(e) => setForm({ ...form, expertise: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Short Biography</label>
              <textarea
                className="form-control"
                rows={4}
                placeholder="Tell founders about your background and how you can help them…"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : 'Save Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
