const express = require('express');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');

const router = express.Router();

async function notify(userId, message, type = 'info') {
  await pool.query(
    'INSERT INTO notifications (user_id, message, type) VALUES ($1, $2, $3)',
    [userId, message, type]
  );
}

// GET /api/investors/profile — Investor's own profile
router.get('/profile', authenticate, requireRole('Investor'), async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM investor_profiles WHERE user_id = $1',
      [req.user.user_id]
    );
    res.json({ profile: result.rows[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/investors/profile
router.put('/profile', authenticate, requireRole('Investor'), async (req, res) => {
  const { organization, interest_area } = req.body;
  try {
    const result = await pool.query(
      'UPDATE investor_profiles SET organization=$1, interest_area=$2 WHERE user_id=$3 RETURNING *',
      [organization, interest_area, req.user.user_id]
    );
    res.json({ profile: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/investors/interest — Show interest in a startup
router.post('/interest', authenticate, requireRole('Investor'), async (req, res) => {
  const { startup_id, message } = req.body;
  if (!startup_id) return res.status(400).json({ message: 'startup_id is required.' });

  try {
    const startupCheck = await pool.query(
      'SELECT startup_id, name, founder_id FROM startups WHERE startup_id = $1',
      [startup_id]
    );
    if (startupCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Startup not found.' });
    }

    const startup = startupCheck.rows[0];

    // Check for duplicate
    const existing = await pool.query(
      "SELECT fund_id FROM funding_requests WHERE startup_id=$1 AND investor_id=$2 AND status IN ('Pending','Interested')",
      [startup_id, req.user.user_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'You have already expressed interest in this startup.' });
    }

    const result = await pool.query(
      'INSERT INTO funding_requests (startup_id, investor_id, message, status) VALUES ($1,$2,$3,$4) RETURNING *',
      [startup_id, req.user.user_id, message, 'Interested']
    );

    await notify(
      startup.founder_id,
      `Investor ${req.user.name} has shown interest in "${startup.name}".`,
      'investment'
    );
    await logAction(req.user.user_id, 'Investment interest shown', startup_id.toString(), req.ip);

    res.status(201).json({ funding_request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/investors/interests — Investor's own interest list
router.get('/interests', authenticate, requireRole('Investor'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT fr.*, s.name as startup_name, s.industry, s.stage, u.name as founder_name
       FROM funding_requests fr
       JOIN startups s ON s.startup_id = fr.startup_id
       JOIN users u ON u.user_id = s.founder_id
       WHERE fr.investor_id = $1
       ORDER BY fr.created_at DESC`,
      [req.user.user_id]
    );
    res.json({ interests: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/investors/funding — Founder sees funding requests for their startup
router.get('/funding', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const startup = await pool.query(
      'SELECT startup_id FROM startups WHERE founder_id = $1',
      [req.user.user_id]
    );
    if (startup.rows.length === 0) return res.json({ funding: [] });

    const result = await pool.query(
      `SELECT fr.*, u.name as investor_name, u.email as investor_email,
              ip.organization, ip.interest_area
       FROM funding_requests fr
       JOIN users u ON u.user_id = fr.investor_id
       LEFT JOIN investor_profiles ip ON ip.user_id = u.user_id
       WHERE fr.startup_id = $1
       ORDER BY fr.created_at DESC`,
      [startup.rows[0].startup_id]
    );
    res.json({ funding: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
