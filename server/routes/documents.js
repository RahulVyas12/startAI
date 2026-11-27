const express = require('express');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// GET /api/documents
router.get('/', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const startup = await pool.query(
      'SELECT startup_id FROM startups WHERE founder_id = $1',
      [req.user.user_id]
    );
    if (startup.rows.length === 0) return res.json({ documents: [] });

    const result = await pool.query(
      'SELECT doc_id, original_name, filename, file_size, mime_type, uploaded_at FROM documents WHERE startup_id = $1 ORDER BY uploaded_at DESC',
      [startup.rows[0].startup_id]
    );
    res.json({ documents: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/documents
router.post(
  '/',
  authenticate,
  requireRole('Founder'),
  (req, res, next) => {
    upload.single('document')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    try {
      const startup = await pool.query(
        'SELECT startup_id FROM startups WHERE founder_id = $1',
        [req.user.user_id]
      );
      if (startup.rows.length === 0) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: 'Create a startup profile first.' });
      }

      const result = await pool.query(
        `INSERT INTO documents (startup_id, filename, original_name, file_size, mime_type)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [
          startup.rows[0].startup_id,
          req.file.filename,
          req.file.originalname,
          req.file.size,
          req.file.mimetype,
        ]
      );

      await logAction(req.user.user_id, 'Document uploaded', req.file.originalname, req.ip);
      res.status(201).json({ document: result.rows[0] });
    } catch (err) {
      console.error(err);
      if (req.file) fs.unlinkSync(req.file.path);
      res.status(500).json({ message: 'Server error.' });
    }
  }
);

// DELETE /api/documents/:id
router.delete('/:id', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const check = await pool.query(
      `SELECT d.doc_id, d.filename FROM documents d
       JOIN startups s ON s.startup_id = d.startup_id
       WHERE d.doc_id = $1 AND s.founder_id = $2`,
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Document not found.' });

    const filePath = path.join(
      __dirname, '..', process.env.UPLOAD_DIR || 'uploads', check.rows[0].filename
    );
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await pool.query('DELETE FROM documents WHERE doc_id = $1', [req.params.id]);
    res.json({ message: 'Document deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/documents/download/:id
router.get('/download/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.*, s.founder_id FROM documents d
       JOIN startups s ON s.startup_id = d.startup_id
       WHERE d.doc_id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Document not found.' });

    const doc = result.rows[0];
    if (req.user.role === 'Founder' && doc.founder_id !== req.user.user_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const filePath = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads', doc.filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File not found on server.' });

    res.download(filePath, doc.original_name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
