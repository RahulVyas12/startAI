import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import '../../styles/components.css';

export default function DiscoverStartups() {
  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ keyword: '', industry: '', stage: '' });
  const [interestModal, setInterestModal] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [shownIds, setShownIds] = useState(new Set());

  const fetchStartups = useCallback(async (f) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f.keyword) params.append('keyword', f.keyword);
      if (f.industry) params.append('industry', f.industry);
      if (f.stage) params.append('stage', f.stage);
      const r = await api.get(`/startups?${params.toString()}`);
      setStartups(r.data.startups || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStartups(filters); }, [filters, fetchStartups]);

  const showInterest = async () => {
    setSending(true);
    try {
      await api.post('/investors/interest', { startup_id: interestModal.startup_id, message });
      setShownIds((p) => new Set([...p, interestModal.startup_id]));
      toast.success('Interest recorded! The founder has been notified.');
      setInterestModal(null);
      setMessage('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed.');
    } finally { setSending(false); }
  };

  return (
    <div>
      {/* Filters */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
            <div className="form-group">
              <label className="form-label">Keyword</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search startups…"
                value={filters.keyword}
                onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Industry</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. FinTech, Health"
                value={filters.industry}
                onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Stage</label>
              <select
                className="form-control"
                value={filters.stage}
                onChange={(e) => setFilters({ ...filters, stage: e.target.value })}
              >
                <option value="">All Stages</option>
                {['Idea', 'MVP', 'Growth', 'Scaling'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <button className="btn btn-secondary" onClick={() => setFilters({ keyword: '', industry: '', stage: '' })}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-muted" style={{ textAlign: 'center', padding: 32 }}>Searching…</div>
      ) : startups.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🔍</div>
          <div className="empty-state-title">No startups found</div>
          <div className="empty-state-desc">Try different search filters.</div>
        </div>
      ) : (
        <>
          <p className="text-sm text-secondary" style={{ marginBottom: 14 }}>
            Showing {startups.length} startup{startups.length !== 1 ? 's' : ''}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {startups.map((s) => (
              <div key={s.startup_id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="card-body" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div>
                      <div className="fw-600" style={{ fontSize: 16 }}>{s.name}</div>
                      <div className="text-xs text-muted">{s.founder_name}</div>
                    </div>
                    {s.readiness_score > 0 && (
                      <span className="badge badge-success" style={{ fontSize: 12 }}>
                        {s.readiness_score}/100
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
                    <Badge label={s.stage || 'Idea'} />
                    {s.industry && <span className="badge badge-gray">{s.industry}</span>}
                  </div>
                  {s.description && (
                    <p className="text-sm text-secondary" style={{ lineHeight: 1.6 }}>
                      {s.description.slice(0, 120)}{s.description.length > 120 ? '…' : ''}
                    </p>
                  )}
                </div>
                <div className="card-footer">
                  <button
                    className={`btn btn-sm ${shownIds.has(s.startup_id) ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => !shownIds.has(s.startup_id) && setInterestModal(s)}
                    disabled={shownIds.has(s.startup_id)}
                    style={{ width: '100%' }}
                  >
                    {shownIds.has(s.startup_id) ? '✓ Interest Shown' : '⭐ Show Interest'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Modal
        open={!!interestModal}
        onClose={() => setInterestModal(null)}
        title="Show Investment Interest"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setInterestModal(null)}>Cancel</button>
            <button className="btn btn-success" onClick={showInterest} disabled={sending}>
              {sending ? 'Sending…' : '⭐ Show Interest'}
            </button>
          </>
        }
      >
        {interestModal && (
          <div>
            <p className="text-sm" style={{ marginBottom: 14 }}>
              Express interest in <strong>{interestModal.name}</strong>. The founder will be notified.
            </p>
            <div className="form-group">
              <label className="form-label">Message (optional)</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Introduce yourself and express your interest…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
