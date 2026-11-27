const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Helper: get startup_id for founder
async function getFounderStartup(userId) {
  const r = await pool.query('SELECT startup_id FROM startups WHERE founder_id = $1', [userId]);
  return r.rows[0]?.startup_id || null;
}

// ── Milestones (MUST come before /:id routes) ──────────────────

// GET /api/tasks/milestones
router.get('/milestones', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const startupId = await getFounderStartup(req.user.user_id);
    if (!startupId) return res.json({ milestones: [] });

    const result = await pool.query(
      'SELECT * FROM milestones WHERE startup_id = $1 ORDER BY target_date ASC NULLS LAST',
      [startupId]
    );
    res.json({ milestones: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/tasks/milestones
router.post('/milestones', authenticate, requireRole('Founder'), async (req, res) => {
  const { title, target_date, status } = req.body;
  if (!title) return res.status(400).json({ message: 'Title is required.' });

  try {
    const startupId = await getFounderStartup(req.user.user_id);
    if (!startupId) return res.status(400).json({ message: 'Create a startup profile first.' });

    const result = await pool.query(
      'INSERT INTO milestones (startup_id, title, target_date, status) VALUES ($1,$2,$3,$4) RETURNING *',
      [startupId, title, target_date || null, status || 'Pending']
    );
    res.status(201).json({ milestone: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/tasks/milestones/:id
router.put('/milestones/:id', authenticate, requireRole('Founder'), async (req, res) => {
  const { title, target_date, status } = req.body;
  try {
    const check = await pool.query(
      `SELECT m.milestone_id FROM milestones m JOIN startups s ON s.startup_id = m.startup_id
       WHERE m.milestone_id = $1 AND s.founder_id = $2`,
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Milestone not found.' });

    const result = await pool.query(
      'UPDATE milestones SET title=$1, target_date=$2, status=$3 WHERE milestone_id=$4 RETURNING *',
      [title, target_date || null, status, req.params.id]
    );
    res.json({ milestone: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/tasks/milestones/:id
router.delete('/milestones/:id', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const check = await pool.query(
      `SELECT m.milestone_id FROM milestones m JOIN startups s ON s.startup_id = m.startup_id
       WHERE m.milestone_id = $1 AND s.founder_id = $2`,
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Milestone not found.' });

    await pool.query('DELETE FROM milestones WHERE milestone_id = $1', [req.params.id]);
    res.json({ message: 'Milestone deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// ── Tasks CRUD ─────────────────────────────────────────────────

// GET /api/tasks
router.get('/', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const startupId = await getFounderStartup(req.user.user_id);
    if (!startupId) return res.json({ tasks: [] });

    const result = await pool.query(
      'SELECT * FROM tasks WHERE startup_id = $1 ORDER BY due_date ASC NULLS LAST, created_at DESC',
      [startupId]
    );
    res.json({ tasks: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/tasks
router.post(
  '/',
  authenticate,
  requireRole('Founder'),
  [body('title').trim().notEmpty().withMessage('Title is required.')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { title, description, status, due_date } = req.body;

    try {
      const startupId = await getFounderStartup(req.user.user_id);
      if (!startupId) return res.status(400).json({ message: 'Create a startup profile first.' });

      const result = await pool.query(
        'INSERT INTO tasks (startup_id, title, description, status, due_date) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        [startupId, title, description, status || 'Pending', due_date || null]
      );
      res.status(201).json({ task: result.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error.' });
    }
  }
);

// PUT /api/tasks/:id
router.put('/:id', authenticate, requireRole('Founder'), async (req, res) => {
  const { title, description, status, due_date } = req.body;
  try {
    const check = await pool.query(
      `SELECT t.task_id FROM tasks t JOIN startups s ON s.startup_id = t.startup_id
       WHERE t.task_id = $1 AND s.founder_id = $2`,
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Task not found.' });

    const result = await pool.query(
      'UPDATE tasks SET title=$1, description=$2, status=$3, due_date=$4 WHERE task_id=$5 RETURNING *',
      [title, description, status, due_date || null, req.params.id]
    );
    res.json({ task: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const check = await pool.query(
      `SELECT t.task_id FROM tasks t JOIN startups s ON s.startup_id = t.startup_id
       WHERE t.task_id = $1 AND s.founder_id = $2`,
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Task not found.' });

    await pool.query('DELETE FROM tasks WHERE task_id = $1', [req.params.id]);
    res.json({ message: 'Task deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
