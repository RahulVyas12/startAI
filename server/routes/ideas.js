const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');

const router = express.Router();

// GET /api/ideas  — All ideas for founder's startup
router.get('/', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const startup = await pool.query(
      'SELECT startup_id FROM startups WHERE founder_id = $1',
      [req.user.user_id]
    );
    if (startup.rows.length === 0) {
      return res.json({ ideas: [] });
    }
    const result = await pool.query(
      'SELECT * FROM startup_ideas WHERE startup_id = $1 ORDER BY created_at DESC',
      [startup.rows[0].startup_id]
    );
    res.json({ ideas: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/ideas  — Submit new idea
router.post(
  '/',
  authenticate,
  requireRole('Founder'),
  [
    body('problem').trim().notEmpty().withMessage('Problem is required.'),
    body('solution').trim().notEmpty().withMessage('Solution is required.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { problem, solution, target_market } = req.body;

    try {
      const startup = await pool.query(
        'SELECT startup_id FROM startups WHERE founder_id = $1',
        [req.user.user_id]
      );
      if (startup.rows.length === 0) {
        return res.status(400).json({ message: 'Please create a startup profile first.' });
      }

      const result = await pool.query(
        'INSERT INTO startup_ideas (startup_id, problem, solution, target_market) VALUES ($1,$2,$3,$4) RETURNING *',
        [startup.rows[0].startup_id, problem, solution, target_market]
      );

      await logAction(req.user.user_id, 'Idea submitted', result.rows[0].idea_id.toString(), req.ip);
      res.status(201).json({ message: 'Idea submitted.', idea: result.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error.' });
    }
  }
);

// PUT /api/ideas/:id
router.put(
  '/:id',
  authenticate,
  requireRole('Founder'),
  [
    body('problem').trim().notEmpty().withMessage('Problem is required.'),
    body('solution').trim().notEmpty().withMessage('Solution is required.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { problem, solution, target_market } = req.body;

    try {
      // Ownership check
      const check = await pool.query(
        `SELECT i.idea_id FROM startup_ideas i
         JOIN startups s ON s.startup_id = i.startup_id
         WHERE i.idea_id = $1 AND s.founder_id = $2`,
        [req.params.id, req.user.user_id]
      );
      if (check.rows.length === 0) {
        return res.status(404).json({ message: 'Idea not found.' });
      }

      const result = await pool.query(
        'UPDATE startup_ideas SET problem=$1, solution=$2, target_market=$3 WHERE idea_id=$4 RETURNING *',
        [problem, solution, target_market, req.params.id]
      );
      res.json({ message: 'Idea updated.', idea: result.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error.' });
    }
  }
);

// DELETE /api/ideas/:id
router.delete('/:id', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const check = await pool.query(
      `SELECT i.idea_id FROM startup_ideas i
       JOIN startups s ON s.startup_id = i.startup_id
       WHERE i.idea_id = $1 AND s.founder_id = $2`,
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Idea not found.' });
    }
    await pool.query('DELETE FROM startup_ideas WHERE idea_id = $1', [req.params.id]);
    res.json({ message: 'Idea deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
