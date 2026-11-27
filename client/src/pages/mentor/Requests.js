import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import '../../styles/components.css';

export default function MentorRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [actionId, setActionId] = useState(null);

  useEffect(() => { fetchRequests(); }, []);

  const fetchRequests = async () => {
    try {
      const r = await api.get('/mentors/requests');
      setRequests(r.data.requests || []);
    } finally { setLoading(false); }
  };

  const handleAction = async (reqId, status) => {
    setActionId(reqId);
    try {
      const r = await api.put(`/mentors/requests/${reqId}`, { status });
      setRequests((p) => p.map((req) => req.req_id === reqId ? { ...req, status: r.data.request.status } : req));
      toast.success(`Request ${status.toLowerCase()}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally { setActionId(null); }
  };

  const submitFeedback = async () => {
    if (!feedbackText.trim()) { toast.error('Comments are required.'); return; }
    setSavingFeedback(true);
    try {
      await api.post(`/mentors/feedback/${feedbackModal.req_id}`, { comments: feedbackText });
      toast.success('Feedback submitted.');
      setFeedbackModal(null);
      setFeedbackText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback.');
    } finally { setSavingFeedback(false); }
  };

  if (loading) return <div className="text-muted" style={{ padding: 32 }}>Loading…</div>;

  return (
    <div>
      {requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📬</div>
          <div className="empty-state-title">No mentorship requests</div>
          <div className="empty-state-desc">Founders will send you requests from the Mentors page.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {requests.map((r) => (
            <div key={r.req_id} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                      <div className="fw-600">{r.founder_name}</div>
                      <Badge label={r.status} />
                    </div>
                    <div className="text-sm text-secondary" style={{ marginBottom: 4 }}>
                      <strong>Startup:</strong> {r.startup_name}
                    </div>
                    <div className="text-sm text-secondary" style={{ marginBottom: 4 }}>
                      <strong>Industry:</strong> {r.industry || '—'} · <strong>Stage:</strong> {r.stage || '—'}
                    </div>
                    {r.readiness_score > 0 && (
                      <div className="text-sm" style={{ marginBottom: 4 }}>
                        <strong>AI Readiness Score:</strong>{' '}
                        <span style={{ color: 'var(--success)', fontWeight: 600 }}>{r.readiness_score}/100</span>
                      </div>
                    )}
                    {r.message && (
                      <div className="text-sm text-secondary" style={{ marginBottom: 4 }}>
                        <strong>Message:</strong> {r.message}
                      </div>
                    )}
                    <div className="text-xs text-muted">
                      Requested: {new Date(r.requested_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    {r.status === 'Pending' && (
                      <>
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleAction(r.req_id, 'Accepted')}
                          disabled={actionId === r.req_id}
                        >
                          Accept
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleAction(r.req_id, 'Rejected')}
                          disabled={actionId === r.req_id}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {r.status === 'Accepted' && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => { setFeedbackModal(r); setFeedbackText(''); }}
                      >
                        Add Feedback
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!feedbackModal}
        onClose={() => setFeedbackModal(null)}
        title="Add Feedback"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setFeedbackModal(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={submitFeedback} disabled={savingFeedback}>
              {savingFeedback ? 'Submitting…' : 'Submit Feedback'}
            </button>
          </>
        }
      >
        <p className="text-sm text-secondary" style={{ marginBottom: 14 }}>
          Provide feedback and recommendations for <strong>{feedbackModal?.startup_name}</strong>.
        </p>
        <div className="form-group">
          <label className="form-label">Comments & Recommendations *</label>
          <textarea
            className="form-control"
            rows={5}
            placeholder="Share your feedback, suggestions, and recommendations…"
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
