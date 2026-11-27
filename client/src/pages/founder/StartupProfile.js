import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import '../../styles/components.css';
import './Founder.css';

export default function StartupProfile() {
  const [form, setForm] = useState({ name: '', industry: '', stage: 'Idea', description: '', website: '', location: '' });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api.get('/startups/my')
      .then((r) => {
        if (r.data.startup) {
          const s = r.data.startup;
          setForm({
            name: s.name || '',
            industry: s.industry || '',
            stage: s.stage || 'Idea',
            description: s.description || '',
            website: s.website || '',
            location: s.location || '',
          });
        }
      })
      .finally(() => setFetching(false));
  }, []);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Startup name is required.';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      await api.post('/startups', form);
      toast.success('Startup profile saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div style={{ padding: 32, color: 'var(--text-muted)' }}>Loading…</div>;

  return (
    <div className="startup-form">
      <div className="card">
        <div className="card-header">
          <span className="card-title">🚀 Startup Profile</span>
        </div>
        <div className="card-body">
          <p className="text-sm text-secondary" style={{ marginBottom: 20 }}>
            Create or update the basic details of your startup.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-row" style={{ marginBottom: 16 }}>
              <div className="form-group">
                <label className="form-label">Startup Name *</label>
                <input
                  type="text"
                  className={`form-control ${errors.name ? 'error' : ''}`}
                  placeholder="EcoCart"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="E-commerce / Sustainability"
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row" style={{ marginBottom: 16 }}>
              <div className="form-group">
                <label className="form-label">Stage</label>
                <select className="form-control" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>
                  {['Idea', 'MVP', 'Growth', 'Scaling'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Rajkot, Gujarat"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">Short Description</label>
              <textarea
                className="form-control"
                placeholder="Briefly describe what your startup does…"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Website (optional)</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://ecocart.example.in"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving…' : 'Save Profile'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setForm({ name: '', industry: '', stage: 'Idea', description: '', website: '', location: '' })}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
