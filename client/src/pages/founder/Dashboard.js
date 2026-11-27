import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/ui/Badge';
import '../../styles/components.css';
import './Founder.css';

export default function FounderDashboard() {
  const { user } = useAuth();
  const [startup, setStartup] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [latestReport, setLatestReport] = useState(null);
  const [mentorRequests, setMentorRequests] = useState([]);
  const [fundingInterests, setFundingInterests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [sRes, tRes, mRes, rRes, mrRes, frRes] = await Promise.allSettled([
          api.get('/startups/my'),
          api.get('/tasks'),
          api.get('/tasks/milestones'),
          api.get('/ai/reports'),
          api.get('/mentors/my-requests'),
          api.get('/investors/funding'),
        ]);
        if (sRes.status === 'fulfilled') setStartup(sRes.value.data.startup);
        if (tRes.status === 'fulfilled') setTasks(tRes.value.data.tasks || []);
        if (mRes.status === 'fulfilled') setMilestones(mRes.value.data.milestones || []);
        if (rRes.status === 'fulfilled') {
          const reports = rRes.value.data.reports || [];
          setLatestReport(reports[0] || null);
        }
        if (mrRes.status === 'fulfilled') setMentorRequests(mrRes.value.data.requests || []);
        if (frRes.status === 'fulfilled') setFundingInterests(frRes.value.data.funding || []);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const score = latestReport?.score || 0;
  const pendingMentors = mentorRequests.filter((r) => r.status === 'Pending').length;
  const fundingCount = fundingInterests.filter((f) => f.status === 'Interested').length;
  const dueTasks = tasks.filter((t) => t.status !== 'Completed' && t.due_date).slice(0, 5);
  const upcomingMilestones = milestones.filter((m) => m.status !== 'Achieved').slice(0, 3);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>Loading dashboard…</div>
      </div>
    );
  }

  return (
    <div className="founder-dashboard">
      {/* Welcome */}
      <div className="founder-welcome">
        <div>
          <h2>Welcome back, {user?.name} 👋</h2>
          {startup ? (
            <p className="text-secondary text-sm">Here is the progress of your startup <strong>{startup.name}</strong></p>
          ) : (
            <p className="text-secondary text-sm">
              Get started by{' '}
              <Link to="/founder/startup" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                creating your startup profile
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Readiness Score</div>
          <div className="stat-value" style={{ color: score >= 70 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)' }}>
            {score > 0 ? `${score}/100` : '—'}
          </div>
          <div className="stat-sub">
            {score >= 70 ? 'Good potential' : score >= 50 ? 'Needs work' : 'Run AI analysis'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value">{completedTasks} / {tasks.length}</div>
          <div className="stat-sub">Work items</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Mentor Requests</div>
          <div className="stat-value">{pendingMentors}</div>
          <div className="stat-sub">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Funding Interest</div>
          <div className="stat-value">{fundingCount}</div>
          <div className="stat-sub">Investors interested</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Latest AI Report */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Latest AI Report</span>
            <Link to="/founder/ai-analysis" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          <div className="card-body">
            {latestReport ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <Badge label={latestReport.type} />
                  <span className="text-xs text-muted">
                    {new Date(latestReport.generated_at).toLocaleDateString()}
                  </span>
                </div>
                <div
                  className="text-sm"
                  style={{
                    color: 'var(--text-secondary)',
                    lineHeight: 1.7,
                    maxHeight: 100,
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  {latestReport.data?.slice(0, 220)}…
                </div>
                {latestReport.score && (
                  <div style={{ marginTop: 12 }}>
                    <div className="stat-label">Score</div>
                    <div className="progress-bar-wrap" style={{ marginTop: 4 }}>
                      <div className="progress-bar-fill" style={{ width: `${latestReport.score}%` }} />
                    </div>
                    <span className="text-xs text-muted">{latestReport.score}/100</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">✨</div>
                <div className="empty-state-title">No AI reports yet</div>
                <div className="empty-state-desc">Submit an idea and run an analysis.</div>
                <Link to="/founder/ai-analysis" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                  Run Analysis
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming tasks */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Upcoming Tasks</span>
            <Link to="/founder/tasks" className="btn btn-ghost btn-sm">Manage →</Link>
          </div>
          <div className="card-body" style={{ padding: '8px 0' }}>
            {dueTasks.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <div className="empty-state-title">No pending tasks</div>
                <Link to="/founder/tasks" className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>Add Task</Link>
              </div>
            ) : (
              dueTasks.map((t) => (
                <div key={t.task_id} className="dash-task-item">
                  <div>
                    <div className="text-sm fw-600">{t.title}</div>
                    {t.due_date && (
                      <div className="text-xs text-muted">
                        Due: {new Date(t.due_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  <Badge label={t.status} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Milestones */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Milestones</span>
            <Link to="/founder/tasks" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          <div className="card-body" style={{ padding: '8px 0' }}>
            {upcomingMilestones.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <div className="empty-state-title">No milestones yet</div>
              </div>
            ) : (
              upcomingMilestones.map((m) => (
                <div key={m.milestone_id} className="dash-task-item">
                  <div>
                    <div className="text-sm fw-600">{m.title}</div>
                    {m.target_date && (
                      <div className="text-xs text-muted">
                        Target: {new Date(m.target_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  <Badge label={m.status} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Mentor requests */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Mentor Requests</span>
            <Link to="/founder/mentors" className="btn btn-ghost btn-sm">View →</Link>
          </div>
          <div className="card-body" style={{ padding: '8px 0' }}>
            {mentorRequests.length === 0 ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <div className="empty-state-title">No requests sent</div>
                <Link to="/founder/mentors" className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>Find Mentors</Link>
              </div>
            ) : (
              mentorRequests.slice(0, 4).map((r) => (
                <div key={r.req_id} className="dash-task-item">
                  <div>
                    <div className="text-sm fw-600">{r.mentor_name}</div>
                    <div className="text-xs text-muted">{r.expertise || 'Mentor'}</div>
                  </div>
                  <Badge label={r.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
