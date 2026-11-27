import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import '../../styles/components.css';
import './Founder.css';

const ANALYSIS_TYPES = [
  { id: 'Idea', icon: '💡', label: 'Idea Analysis' },
  { id: 'SWOT', icon: '📊', label: 'SWOT Analysis' },
  { id: 'BMC', icon: '🗂️', label: 'Business Model Canvas' },
  { id: 'Competitor', icon: '🔍', label: 'Competitor Analysis' },
  { id: 'Health', icon: '🏥', label: 'Health Score' },
];

export default function AIAnalysis() {
  const [ideas, setIdeas] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedIdea, setSelectedIdea] = useState('');
  const [selectedType, setSelectedType] = useState('Idea');
  const [analyzing, setAnalyzing] = useState(false);
  const [activeReport, setActiveReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/ideas'), api.get('/ai/reports')])
      .then(([ideasR, reportsR]) => {
        setIdeas(ideasR.data.ideas || []);
        setReports(reportsR.data.reports || []);
        if (ideasR.data.ideas?.length) setSelectedIdea(ideasR.data.ideas[0].idea_id);
      })
      .finally(() => setLoading(false));
  }, []);

  const runAnalysis = async () => {
    if (!selectedIdea) { toast.error('Select an idea first.'); return; }
    setAnalyzing(true);
    setActiveReport(null);
    try {
      const r = await api.post('/ai/analyze', { idea_id: selectedIdea, type: selectedType });
      setReports((prev) => [r.data.report, ...prev]);
      setActiveReport(r.data.report);
      toast.success('Analysis complete!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Analysis failed. Try again.');
    } finally { setAnalyzing(false); }
  };

  if (loading) return <Spinner text="Loading…" />;

  return (
    <div className="ai-section">
      {/* Run new analysis */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <span className="card-title">✨ Run AI Analysis</span>
        </div>
        <div className="card-body">
          <div className="alert alert-info" style={{ marginBottom: 20 }}>
            ℹ️ AI-generated content is decision support only and not a guarantee. Please verify the facts and discuss with a mentor.
          </div>

          {ideas.length === 0 ? (
            <div className="alert alert-warning">
              ⚠️ No ideas found. Please submit an idea from the Ideas page first.
            </div>
          ) : (
            <>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Select Idea</label>
                <select
                  className="form-control"
                  value={selectedIdea}
                  onChange={(e) => setSelectedIdea(e.target.value)}
                >
                  {ideas.map((idea) => (
                    <option key={idea.idea_id} value={idea.idea_id}>
                      {idea.problem.slice(0, 80)}…
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Analysis Type</label>
                <div className="ai-type-grid">
                  {ANALYSIS_TYPES.map((t) => (
                    <button
                      key={t.id}
                      className={`ai-type-btn ${selectedType === t.id ? 'selected' : ''}`}
                      onClick={() => setSelectedType(t.id)}
                    >
                      <div className="ai-type-btn__icon">{t.icon}</div>
                      <div className="ai-type-btn__label">{t.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button className="btn btn-primary" onClick={runAnalysis} disabled={analyzing}>
                {analyzing ? (
                  <><Spinner size={14} /> Analysing…</>
                ) : '✨ Analyse with AI'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Active result */}
      {activeReport && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className="card-title">Analysis Result</span>
              <Badge label={activeReport.type} />
              {activeReport.score && (
                <span className="badge badge-success" style={{ fontSize: 13, padding: '3px 10px' }}>
                  Score: {activeReport.score}/100
                </span>
              )}
            </div>
          </div>
          <div className="card-body">
            <div className="ai-report-card">
              <pre className="ai-report-content">{activeReport.data}</pre>
            </div>
            <div className="ai-notice">
              ⚠️ AI-generated content is decision support only and not a guarantee. Please verify the facts and discuss with a mentor before making decisions.
            </div>
          </div>
        </div>
      )}

      {/* Report history */}
      {reports.length > 0 && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Report History</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {reports.map((r) => (
              <div
                key={r.report_id}
                style={{
                  padding: '12px 20px',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  background: activeReport?.report_id === r.report_id ? '#f0f1ff' : 'transparent',
                  transition: 'background 0.1s',
                }}
                onClick={() => setActiveReport(r)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <Badge label={r.type} />
                    {r.score && <span className="text-xs text-muted">Score: {r.score}/100</span>}
                  </div>
                  <span className="text-xs text-muted">
                    {new Date(r.generated_at).toLocaleDateString()}
                  </span>
                </div>
                {r.problem && (
                  <p className="text-xs text-muted" style={{ marginTop: 4 }}>
                    {r.problem?.slice(0, 60)}…
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
