import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import '../../styles/components.css';
import './Founder.css';

export default function MentorBrowse() {
  const [mentors, setMentors] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('browse');
  const [requestModal, setRequestModal] = useState(null); // mentor object
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/mentors'), api.get('/mentors/my-requests')])
      .then(([mRes, rRes]) => {
        setMentors(mRes.data.mentors || []);
        setMyRequests(rRes.data.requests || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const sendRequest = async () => {
    setSending(true);
    try {
      const r = await api.post('/mentors/request', { mentor_id: requestModal.user_id, message });
      setMyRequests((p) => [r.data.request, ...p]);
      toast.success('Mentorship request sent!');
      setRequestModal(null);
      setMessage('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request.');
    } finally { setSending(false); }
  };

  if (loading) return <div className="text-muted" style={{ padding: 32 }}>Loading…</div>;

  return (
    <div>
      <div className="tabs">
        <button className={`tab-btn ${activeTab === 'browse' ? 'active' : ''}`} onClick={() => setActiveTab('browse')}>
          Browse Mentors ({mentors.length})
        </button>
        <button className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`} onClick={() => setActiveTab('requests')}>
          My Requests ({myRequests.length})
        </button>
      </div>

      {activeTab === 'browse' && (
        mentors.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🎓</div>
            <div className="empty-state-title">No mentors available</div>
            <div className="empty-state-desc">Mentors will appear here once they register on the platform.</div>
          </div>
        ) : (
          <div className="mentor-grid">
            {mentors.map((m) => (
              <div key={m.user_id} className="mentor-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="mentor-card__avatar">{m.name.charAt(0)}</div>
                  <div>
                    <div className="mentor-card__name">{m.name}</div>
                    <div className="mentor-card__exp">{m.expertise || 'Mentor'}</div>
                  </div>
                </div>
                {m.bio && <p className="mentor-card__bio">{m.bio.slice(0, 120)}{m.bio.length > 120 ? '…' : ''}</p>}
                <button className="btn btn-primary btn-sm" style={{ marginTop: 6 }} onClick={() => setRequestModal(m)}>
                  Request Mentorship
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {activeTab === 'requests' && (
        myRequests.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">📬</div><div className="empty-state-title">No requests sent</div></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Mentor</th><th>Expertise</th><th>Status</th><th>Requested</th></tr></thead>
              <tbody>
                {myRequests.map((r) => (
                  <tr key={r.req_id}>
                    <td className="fw-600 text-sm">{r.mentor_name}</td>
                    <td className="text-sm text-secondary">{r.expertise || '—'}</td>
                    <td><Badge label={r.status} /></td>
                    <td className="text-xs text-muted">{new Date(r.requested_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      <Modal
        open={!!requestModal}
        onClose={() => { setRequestModal(null); setMessage(''); }}
        title="Request Mentorship"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRequestModal(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={sendRequest} disabled={sending}>
              {sending ? 'Sending…' : 'Send Request'}
            </button>
          </>
        }
      >
        {requestModal && (
          <div>
            <p className="text-sm" style={{ marginBottom: 14 }}>
              Send a mentorship request to <strong>{requestModal.name}</strong>
              {requestModal.expertise && ` (${requestModal.expertise})`}.
            </p>
            <div className="form-group">
              <label className="form-label">Message (optional)</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Introduce yourself and explain what guidance you're looking for…"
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
