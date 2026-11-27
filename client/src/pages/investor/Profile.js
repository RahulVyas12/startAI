import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import '../../styles/components.css';

export default function InvestorProfile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ organization: '', interest_area: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/investors/profile')
      .then((r) => { if (r.data.profile) setForm({ organization: r.data.profile.organization || '', interest_area: r.data.profile.interest_area || '' }); });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/investors/profile', form);
      toast.success('Profile updated.');
    } catch { toast.error('Save failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="card">
        <div className="card-header"><span className="card-title">👤 Investor Profile</span></div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--success)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700 }}>
              {user?.name?.charAt(0)}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{user?.name}</div>
              <div className="text-sm text-secondary">{user?.email}</div>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">Organization</label>
              <input type="text" className="form-control" placeholder='e.g. "GreenSeed Capital" or "Individual"' value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} />
            </div>
            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Areas of Interest</label>
              <input type="text" className="form-control" placeholder="e.g. FinTech, AgriTech, SaaS" value={form.interest_area} onChange={(e) => setForm({ ...form, interest_area: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save Profile'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
