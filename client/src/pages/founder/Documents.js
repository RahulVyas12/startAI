import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import '../../styles/components.css';
import './Founder.css';

const FILE_ICONS = {
  'application/pdf': '📄',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '📊',
  'image/png': '🖼️',
  'image/jpeg': '🖼️',
};

function formatBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const fileInput = useRef();

  useEffect(() => { fetchDocs(); }, []);

  const fetchDocs = async () => {
    try {
      const r = await api.get('/documents');
      setDocs(r.data.documents || []);
    } finally { setLoading(false); }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const MAX = 5 * 1024 * 1024;
    if (file.size > MAX) { toast.error('File exceeds 5 MB limit.'); return; }

    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'image/png', 'image/jpeg'];
    if (!allowed.includes(file.type)) { toast.error('Only PDF, DOCX, PPTX, PNG, JPG allowed.'); return; }

    const formData = new FormData();
    formData.append('document', file);
    setUploading(true);
    try {
      const r = await api.post('/documents', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setDocs((p) => [r.data.document, ...p]);
      toast.success('File uploaded.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally { setUploading(false); fileInput.current.value = ''; }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/documents/${deleteId}`);
      setDocs((p) => p.filter((d) => d.doc_id !== deleteId));
      toast.success('Document deleted.');
      setDeleteId(null);
    } catch { toast.error('Delete failed.'); }
  };

  return (
    <div>
      {/* Upload area */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Upload Document</h3>
              <p className="text-sm text-secondary">Supported: PDF, DOCX, PPTX, PNG, JPG — max 5 MB</p>
            </div>
            <div>
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,.pptx,.png,.jpg,.jpeg"
                onChange={handleUpload}
                style={{ display: 'none' }}
                id="doc-upload"
              />
              <label htmlFor="doc-upload" className={`btn btn-primary ${uploading ? 'disabled' : ''}`} style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                {uploading ? 'Uploading…' : '📁 Choose File'}
              </label>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-muted" style={{ textAlign: 'center', padding: 32 }}>Loading…</div>
      ) : docs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📄</div>
          <div className="empty-state-title">No documents uploaded</div>
          <div className="empty-state-desc">Upload business plans, pitch decks, and presentations.</div>
        </div>
      ) : (
        <div className="doc-list">
          {docs.map((doc) => (
            <div key={doc.doc_id} className="doc-item">
              <div className="doc-item__info">
                <span className="doc-item__icon">{FILE_ICONS[doc.mime_type] || '📎'}</span>
                <div>
                  <div className="doc-item__name">{doc.original_name}</div>
                  <div className="doc-item__meta">
                    {formatBytes(doc.file_size)} · {new Date(doc.uploaded_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <a
                  href={`/api/documents/download/${doc.doc_id}`}
                  className="btn btn-secondary btn-sm"
                  download
                >
                  ↓ Download
                </a>
                <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(doc.doc_id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Document"
        message="This will permanently delete the document."
      />
    </div>
  );
}
