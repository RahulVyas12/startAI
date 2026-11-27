const express = require('express');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');

const router = express.Router();

// Helper: create notification
async function notify(userId, message, type = 'info') {
  await pool.query(
    'INSERT INTO notifications (user_id, message, type) VALUES ($1, $2, $3)',
    [userId, message, type]
  );
}

// GET /api/mentors — List all mentors (for Founders to browse)
router.get('/', authenticate, requireRole('Founder', 'Admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.user_id, u.name, u.email, mp.expertise, mp.bio
       FROM users u JOIN mentor_profiles mp ON mp.user_id = u.user_id
       WHERE u.role = 'Mentor'
       ORDER BY u.name`
    );
    res.json({ mentors: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/mentors/profile — Mentor's own profile
router.get('/profile', authenticate, requireRole('Mentor'), async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM mentor_profiles WHERE user_id = $1',
      [req.user.user_id]
    );
    res.json({ profile: result.rows[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/mentors/profile — Update mentor profile
router.put('/profile', authenticate, requireRole('Mentor'), async (req, res) => {
  const { expertise, bio } = req.body;
  try {
    const result = await pool.query(
      'UPDATE mentor_profiles SET expertise=$1, bio=$2 WHERE user_id=$3 RETURNING *',
      [expertise, bio, req.user.user_id]
    );
    res.json({ profile: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/mentors/request — Founder sends mentorship request
router.post('/request', authenticate, requireRole('Founder'), async (req, res) => {
  const { mentor_id, message } = req.body;
  if (!mentor_id) return res.status(400).json({ message: 'mentor_id is required.' });

  try {
    const mentorCheck = await pool.query(
      "SELECT user_id, name FROM users WHERE user_id = $1 AND role = 'Mentor'",
      [mentor_id]
    );
    if (mentorCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Mentor not found.' });
    }

    const startup = await pool.query(
      'SELECT startup_id, name FROM startups WHERE founder_id = $1',
      [req.user.user_id]
    );
    if (startup.rows.length === 0) {
      return res.status(400).json({ message: 'Create a startup profile first.' });
    }

    // Check for existing pending/accepted request
    const existing = await pool.query(
      `SELECT req_id FROM mentorship_requests
       WHERE founder_id = $1 AND mentor_id = $2 AND status IN ('Pending', 'Accepted')`,
      [req.user.user_id, mentor_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'Request already sent to this mentor.' });
    }

    const result = await pool.query(
      `INSERT INTO mentorship_requests (founder_id, mentor_id, startup_id, message)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [req.user.user_id, mentor_id, startup.rows[0].startup_id, message]
    );

    await notify(
      mentor_id,
      `${req.user.name} has sent you a mentorship request for "${startup.rows[0].name}".`,
      'mentorship'
    );
    await logAction(req.user.user_id, 'Mentorship request sent', mentor_id.toString(), req.ip);

    res.status(201).json({ request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/mentors/requests — Mentor views incoming requests
router.get('/requests', authenticate, requireRole('Mentor'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT mr.*, u.name as founder_name, u.email as founder_email,
              s.name as startup_name, s.industry, s.stage,
              (SELECT score FROM ai_reports WHERE startup_id = s.startup_id ORDER BY generated_at DESC LIMIT 1) as readiness_score
       FROM mentorship_requests mr
       JOIN users u ON u.user_id = mr.founder_id
       JOIN startups s ON s.startup_id = mr.startup_id
       WHERE mr.mentor_id = $1
       ORDER BY mr.requested_at DESC`,
      [req.user.user_id]
    );
    res.json({ requests: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/mentors/my-requests — Founder views their sent requests
router.get('/my-requests', authenticate, requireRole('Founder'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT mr.*, u.name as mentor_name, u.email as mentor_email, mp.expertise
       FROM mentorship_requests mr
       JOIN users u ON u.user_id = mr.mentor_id
       LEFT JOIN mentor_profiles mp ON mp.user_id = u.user_id
       WHERE mr.founder_id = $1
       ORDER BY mr.requested_at DESC`,
      [req.user.user_id]
    );
    res.json({ requests: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/mentors/requests/:id — Mentor accepts/rejects
router.put('/requests/:id', authenticate, requireRole('Mentor'), async (req, res) => {
  const { status } = req.body;
  if (!['Accepted', 'Rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be Accepted or Rejected.' });
  }

  try {
    const check = await pool.query(
      'SELECT * FROM mentorship_requests WHERE req_id = $1 AND mentor_id = $2',
      [req.params.id, req.user.user_id]
    );
    if (check.rows.length === 0) return res.status(404).json({ message: 'Request not found.' });

    const req_ = check.rows[0];
    const result = await pool.query(
      'UPDATE mentorship_requests SET status=$1 WHERE req_id=$2 RETURNING *',
      [status, req.params.id]
    );

    await notify(
      req_.founder_id,
      `Your mentorship request has been ${status.toLowerCase()} by ${req.user.name}.`,
      'mentorship'
    );
    await logAction(req.user.user_id, `Mentorship request ${status}`, req.params.id, req.ip);

    res.json({ request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/mentors/feedback/:req_id — Mentor adds feedback
router.post('/feedback/:req_id', authenticate, requireRole('Mentor'), async (req, res) => {
  const { comments } = req.body;
  if (!comments) return res.status(400).json({ message: 'Comments are required.' });

  try {
    const check = await pool.query(
      "SELECT * FROM mentorship_requests WHERE req_id = $1 AND mentor_id = $2 AND status = 'Accepted'",
      [req.params.req_id, req.user.user_id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Accepted request not found.' });
    }

    const result = await pool.query(
      'INSERT INTO mentor_feedback (req_id, comments) VALUES ($1,$2) RETURNING *',
      [req.params.req_id, comments]
    );

    await notify(
      check.rows[0].founder_id,
      `${req.user.name} has left feedback on your mentorship request.`,
      'feedback'
    );

    res.status(201).json({ feedback: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/mentors/feedback/:req_id
router.get('/feedback/:req_id', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM mentor_feedback WHERE req_id = $1 ORDER BY created_at DESC',
      [req.params.req_id]
    );
    res.json({ feedback: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
