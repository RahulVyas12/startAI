import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import '../../styles/components.css';
import './Founder.css';

const EMPTY_TASK = { title: '', description: '', status: 'Pending', due_date: '' };
const EMPTY_MILESTONE = { title: '', target_date: '', status: 'Pending' };

export default function Tasks() {
  const [activeTab, setActiveTab] = useState('tasks');
  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [savingTask, setSavingTask] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState(null);

  const [showMsModal, setShowMsModal] = useState(false);
  const [editMs, setEditMs] = useState(null);
  const [msForm, setMsForm] = useState(EMPTY_MILESTONE);
  const [savingMs, setSavingMs] = useState(false);
  const [deleteMsId, setDeleteMsId] = useState(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    const [tRes, mRes] = await Promise.allSettled([api.get('/tasks'), api.get('/tasks/milestones')]);
    if (tRes.status === 'fulfilled') setTasks(tRes.value.data.tasks || []);
    if (mRes.status === 'fulfilled') setMilestones(mRes.value.data.milestones || []);
    setLoading(false);
  };

  // Tasks CRUD
  const openAddTask = () => { setEditTask(null); setTaskForm(EMPTY_TASK); setShowTaskModal(true); };
  const openEditTask = (t) => { setEditTask(t); setTaskForm({ title: t.title, description: t.description || '', status: t.status, due_date: t.due_date ? t.due_date.slice(0, 10) : '' }); setShowTaskModal(true); };
  const saveTask = async () => {
    if (!taskForm.title.trim()) { toast.error('Title is required.'); return; }
    setSavingTask(true);
    try {
      if (editTask) {
        const r = await api.put(`/tasks/${editTask.task_id}`, taskForm);
        setTasks((p) => p.map((t) => t.task_id === editTask.task_id ? r.data.task : t));
        toast.success('Task updated.');
      } else {
        const r = await api.post('/tasks', taskForm);
        setTasks((p) => [r.data.task, ...p]);
        toast.success('Task added.');
      }
      setShowTaskModal(false);
    } catch { toast.error('Save failed.'); }
    finally { setSavingTask(false); }
  };
  const deleteTask = async () => {
    try { await api.delete(`/tasks/${deleteTaskId}`); setTasks((p) => p.filter((t) => t.task_id !== deleteTaskId)); toast.success('Deleted.'); setDeleteTaskId(null); }
    catch { toast.error('Delete failed.'); }
  };

  // Milestones CRUD
  const openAddMs = () => { setEditMs(null); setMsForm(EMPTY_MILESTONE); setShowMsModal(true); };
  const openEditMs = (m) => { setEditMs(m); setMsForm({ title: m.title, target_date: m.target_date ? m.target_date.slice(0, 10) : '', status: m.status }); setShowMsModal(true); };
  const saveMs = async () => {
    if (!msForm.title.trim()) { toast.error('Title is required.'); return; }
    setSavingMs(true);
    try {
      if (editMs) {
        const r = await api.put(`/tasks/milestones/${editMs.milestone_id}`, msForm);
        setMilestones((p) => p.map((m) => m.milestone_id === editMs.milestone_id ? r.data.milestone : m));
        toast.success('Milestone updated.');
      } else {
        const r = await api.post('/tasks/milestones', msForm);
        setMilestones((p) => [...p, r.data.milestone]);
        toast.success('Milestone added.');
      }
      setShowMsModal(false);
    } catch { toast.error('Save failed.'); }
    finally { setSavingMs(false); }
  };
  const deleteMs = async () => {
    try { await api.delete(`/tasks/milestones/${deleteMsId}`); setMilestones((p) => p.filter((m) => m.milestone_id !== deleteMsId)); toast.success('Deleted.'); setDeleteMsId(null); }
    catch { toast.error('Delete failed.'); }
  };

  if (loading) return <div className="text-muted" style={{ padding: 32 }}>Loading…</div>;

  return (
    <div className="tasks-page">
      <div className="tabs">
        <button className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>
          Tasks ({tasks.length})
        </button>
        <button className={`tab-btn ${activeTab === 'milestones' ? 'active' : ''}`} onClick={() => setActiveTab('milestones')}>
          Milestones ({milestones.length})
        </button>
      </div>

      {activeTab === 'tasks' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button className="btn btn-primary" onClick={openAddTask}>+ Add Task</button>
          </div>
          {tasks.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">✓</div><div className="empty-state-title">No tasks yet</div></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Task</th><th>Status</th><th>Due Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {tasks.map((t) => (
                    <tr key={t.task_id}>
                      <td>
                        <div className="fw-600 text-sm">{t.title}</div>
                        {t.description && <div className="text-xs text-muted">{t.description}</div>}
                      </td>
                      <td><Badge label={t.status} /></td>
                      <td className="text-sm text-muted">{t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEditTask(t)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteTaskId(t.task_id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'milestones' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button className="btn btn-primary" onClick={openAddMs}>+ Add Milestone</button>
          </div>
          {milestones.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🏁</div><div className="empty-state-title">No milestones yet</div></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Milestone</th><th>Status</th><th>Target Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {milestones.map((m) => (
                    <tr key={m.milestone_id}>
                      <td className="fw-600 text-sm">{m.title}</td>
                      <td><Badge label={m.status} /></td>
                      <td className="text-sm text-muted">{m.target_date ? new Date(m.target_date).toLocaleDateString() : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openEditMs(m)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleteMsId(m.milestone_id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Task Modal */}
      <Modal open={showTaskModal} onClose={() => setShowTaskModal(false)} title={editTask ? 'Edit Task' : 'Add Task'}
        footer={<><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" onClick={saveTask} disabled={savingTask}>{savingTask ? 'Saving…' : 'Save'}</button></>}>
        <div className="form-group" style={{ marginBottom: 12 }}><label className="form-label">Title *</label><input className="form-control" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} /></div>
        <div className="form-group" style={{ marginBottom: 12 }}><label className="form-label">Description</label><textarea className="form-control" rows={2} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}>{['Pending','In Progress','Completed'].map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-control" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} /></div>
        </div>
      </Modal>

      {/* Milestone Modal */}
      <Modal open={showMsModal} onClose={() => setShowMsModal(false)} title={editMs ? 'Edit Milestone' : 'Add Milestone'}
        footer={<><button className="btn btn-secondary" onClick={() => setShowMsModal(false)}>Cancel</button><button className="btn btn-primary" onClick={saveMs} disabled={savingMs}>{savingMs ? 'Saving…' : 'Save'}</button></>}>
        <div className="form-group" style={{ marginBottom: 12 }}><label className="form-label">Title *</label><input className="form-control" value={msForm.title} onChange={(e) => setMsForm({ ...msForm, title: e.target.value })} /></div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={msForm.status} onChange={(e) => setMsForm({ ...msForm, status: e.target.value })}>{['Pending','In Progress','Achieved'].map((s) => <option key={s}>{s}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Target Date</label><input type="date" className="form-control" value={msForm.target_date} onChange={(e) => setMsForm({ ...msForm, target_date: e.target.value })} /></div>
        </div>
      </Modal>

      <ConfirmDialog open={!!deleteTaskId} onClose={() => setDeleteTaskId(null)} onConfirm={deleteTask} title="Delete Task" message="Delete this task permanently?" />
      <ConfirmDialog open={!!deleteMsId} onClose={() => setDeleteMsId(null)} onConfirm={deleteMs} title="Delete Milestone" message="Delete this milestone permanently?" />
    </div>
  );
}
