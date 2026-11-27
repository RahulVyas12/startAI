import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import '../../styles/components.css';
import './Founder.css';

const EMPTY_FORM = { problem: '', solution: '', target_market: '' };

export default function Ideas() {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editIdea, setEditIdea] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { fetchIdeas(); }, []);

  const fetchIdeas = async () => {
    try {
      const r = await api.get('/ideas');
      setIdeas(r.data.ideas || []);
    } catch { toast.error('Failed to load ideas.'); }
    finally { setLoading(false); }
  };

  const openAdd = () => { setEditIdea(null); setForm(EMPTY_FORM); setErrors({}); setShowModal(true); };
  const openEdit = (idea) => { setEditIdea(idea); setForm({ problem: idea.problem, solution: idea.solution, target_market: idea.target_market || '' }); setErrors({}); setShowModal(true); };

  const validate = () => {
    const e = {};
    if (!form.problem.trim()) e.problem = 'Problem is required.';
    if (!form.solution.trim()) e.solution = 'Solution is required.';
    return e;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      if (editIdea) {
        const r = await api.put(`/ideas/${editIdea.idea_id}`, form);
        setIdeas((prev) => prev.map((i) => i.idea_id === editIdea.idea_id ? r.data.idea : i));
        toast.success('Idea updated.');
      } else {
        const r = await api.post('/ideas', form);
        setIdeas((prev) => [r.data.idea, ...prev]);
        toast.success('Idea submitted.');
      }
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed.');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/ideas/${deleteId}`);
      setIdeas((prev) => prev.filter((i) => i.idea_id !== deleteId));
      toast.success('Idea deleted.');
      setDeleteId(null);
    } catch { toast.error('Delete failed.'); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>Submitted Ideas</h3>
          <p className="text-sm text-secondary">Describe your problem, solution and target market clearly — the AI uses these details for analysis.</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>+ Submit Idea</button>
      </div>

      {loading ? (
        <div className="text-muted" style={{ padding: 32, textAlign: 'center' }}>Loading…</div>
      ) : ideas.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💡</div>
          <div className="empty-state-title">No ideas yet</div>
          <div className="empty-state-desc">Submit your first startup idea to get started.</div>
          <button className="btn btn-primary btn-sm" onClick={openAdd} style={{ marginTop: 12 }}>Submit Idea</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {ideas.map((idea) => (
            <div key={idea.idea_id} className="card">
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ marginBottom: 10 }}>
                      <span className="text-xs text-muted" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Problem</span>
                      <p className="text-sm" style={{ marginTop: 3 }}>{idea.problem}</p>
                    </div>
                    <div style={{ marginBottom: 10 }}>
                      <span className="text-xs text-muted" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Proposed Solution</span>
                      <p className="text-sm" style={{ marginTop: 3 }}>{idea.solution}</p>
                    </div>
                    {idea.target_market && (
                      <div>
                        <span className="text-xs text-muted" style={{ textTransform: 'uppercase', fontWeight: 600 }}>Target Market</span>
                        <p className="text-sm" style={{ marginTop: 3 }}>{idea.target_market}</p>
                      </div>
                    )}
                    <div className="text-xs text-muted" style={{ marginTop: 8 }}>
                      Submitted: {new Date(idea.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => openEdit(idea)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(idea.idea_id)}>Delete</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editIdea ? 'Edit Idea' : 'Submit Your Idea'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : editIdea ? 'Update Idea' : 'Submit Idea'}
            </button>
          </>
        }
      >
        <p className="text-sm text-secondary" style={{ marginBottom: 16 }}>
          Describe your idea clearly — the AI uses these details for analysis.
        </p>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Problem *</label>
          <textarea
            className={`form-control ${errors.problem ? 'error' : ''}`}
            placeholder="What problem does your startup solve?"
            rows={3}
            value={form.problem}
            onChange={(e) => setForm({ ...form, problem: e.target.value })}
          />
          {errors.problem && <span className="form-error">{errors.problem}</span>}
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Proposed Solution *</label>
          <textarea
            className={`form-control ${errors.solution ? 'error' : ''}`}
            placeholder="How does your startup solve this problem?"
            rows={3}
            value={form.solution}
            onChange={(e) => setForm({ ...form, solution: e.target.value })}
          />
          {errors.solution && <span className="form-error">{errors.solution}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Target Market</label>
          <textarea
            className="form-control"
            placeholder="Who are your target customers?"
            rows={2}
            value={form.target_market}
            onChange={(e) => setForm({ ...form, target_market: e.target.value })}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Idea"
        message="This will permanently delete this idea and its AI reports. Continue?"
        loading={deleting}
      />
    </div>
  );
}
