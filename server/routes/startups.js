const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');

const router = express.Router();

// GET /api/startups/my  — Founder's own startup
router.get('/my', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM startups WHERE founder_id = $1 ORDER BY created_at DESC LIMIT 1',
      [req.user.user_id]
    );
    res.json({ startup: result.rows[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/startups  — Create or update startup profile
router.post(
  '/',
  authenticate,
  requireRole('Founder'),
  [
    body('name').trim().notEmpty().withMessage('Startup name is required.'),
    body('stage')
      .optional()
      .isIn(['Idea', 'MVP', 'Growth', 'Scaling'])
      .withMessage('Invalid stage.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, industry, stage, description, website, location } = req.body;

    try {
      // Check if founder already has a startup
      const existing = await pool.query(
        'SELECT startup_id FROM startups WHERE founder_id = $1',
        [req.user.user_id]
      );

      let startup;
      if (existing.rows.length > 0) {
        const result = await pool.query(
          `UPDATE startups SET name=$1, industry=$2, stage=$3, description=$4, website=$5, location=$6
           WHERE founder_id=$7 RETURNING *`,
          [name, industry, stage || 'Idea', description, website, location, req.user.user_id]
        );
        startup = result.rows[0];
      } else {
        const result = await pool.query(
          `INSERT INTO startups (founder_id, name, industry, stage, description, website, location)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [req.user.user_id, name, industry, stage || 'Idea', description, website, location]
        );
        startup = result.rows[0];
      }

      await logAction(req.user.user_id, 'Startup profile saved', startup.startup_id.toString(), req.ip);
      res.json({ message: 'Startup profile saved.', startup });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: 'Server error.' });
    }
  }
);

// GET /api/startups/:id — Public startup details
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, u.name as founder_name, u.email as founder_email
       FROM startups s JOIN users u ON u.user_id = s.founder_id
       WHERE s.startup_id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Startup not found.' });
    }

    // Founders can only see their own; others can see any
    const startup = result.rows[0];
    if (req.user.role === 'Founder' && startup.founder_id !== req.user.user_id) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    res.json({ startup });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/startups — Investor/Admin browsing with filters
router.get('/', authenticate, requireRole('Investor', 'Admin', 'Mentor'), async (req, res) => {
  const { keyword, industry, stage, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT s.startup_id, s.name, s.industry, s.stage, s.description, s.location,
             u.name as founder_name,
             COALESCE(
               (SELECT score FROM ai_reports WHERE startup_id = s.startup_id ORDER BY generated_at DESC LIMIT 1),
               0
             ) as readiness_score
      FROM startups s
      JOIN users u ON u.user_id = s.founder_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (keyword) {
      query += ` AND (s.name ILIKE $${pIdx} OR s.description ILIKE $${pIdx})`;
      params.push(`%${keyword}%`);
      pIdx++;
    }
    if (industry) {
      query += ` AND s.industry ILIKE $${pIdx}`;
      params.push(`%${industry}%`);
      pIdx++;
    }
    if (stage) {
      query += ` AND s.stage = $${pIdx}`;
      params.push(stage);
      pIdx++;
    }

    query += ` ORDER BY s.created_at DESC LIMIT $${pIdx} OFFSET $${pIdx + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Count query
    let countQuery = `SELECT COUNT(*) FROM startups s WHERE 1=1`;
    const countParams = [];
    let cIdx = 1;
    if (keyword) { countQuery += ` AND (s.name ILIKE $${cIdx} OR s.description ILIKE $${cIdx})`; countParams.push(`%${keyword}%`); cIdx++; }
    if (industry) { countQuery += ` AND s.industry ILIKE $${cIdx}`; countParams.push(`%${industry}%`); cIdx++; }
    if (stage) { countQuery += ` AND s.stage = $${cIdx}`; countParams.push(stage); cIdx++; }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      startups: result.rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
