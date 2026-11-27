const express = require('express');
const pool = require('../config/db');
const { authenticate, requireRole, logAction } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/stats
router.get('/stats', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const [users, startups, aiReports, pendingApprovals] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM users'),
      pool.query('SELECT COUNT(*) FROM startups'),
      pool.query('SELECT COUNT(*) FROM ai_reports'),
      pool.query("SELECT COUNT(*) FROM mentorship_requests WHERE status = 'Pending'"),
    ]);

    res.json({
      stats: {
        total_users: parseInt(users.rows[0].count),
        total_startups: parseInt(startups.rows[0].count),
        total_ai_reports: parseInt(aiReports.rows[0].count),
        pending_approvals: parseInt(pendingApprovals.rows[0].count),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/admin/users
router.get('/users', authenticate, requireRole('Admin'), async (req, res) => {
  const { page = 1, limit = 20, role, search } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT u.user_id, u.name, u.email, u.role, u.created_at,
             CASE
               WHEN u.role = 'Mentor' THEN mp.expertise
               WHEN u.role = 'Investor' THEN ip.organization
               ELSE NULL
             END as extra_info
      FROM users u
      LEFT JOIN mentor_profiles mp ON mp.user_id = u.user_id
      LEFT JOIN investor_profiles ip ON ip.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (role) { query += ` AND u.role = $${pIdx}`; params.push(role); pIdx++; }
    if (search) { query += ` AND (u.name ILIKE $${pIdx} OR u.email ILIKE $${pIdx})`; params.push(`%${search}%`); pIdx++; }

    query += ` ORDER BY u.created_at DESC LIMIT $${pIdx} OFFSET $${pIdx + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    let countQ = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const cp = [];
    let ci = 1;
    if (role) { countQ += ` AND role = $${ci}`; cp.push(role); ci++; }
    if (search) { countQ += ` AND (name ILIKE $${ci} OR email ILIKE $${ci})`; cp.push(`%${search}%`); ci++; }
    const countR = await pool.query(countQ, cp);

    res.json({
      users: result.rows,
      pagination: {
        total: parseInt(countR.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const user = await pool.query('SELECT user_id, name, role FROM users WHERE user_id = $1', [req.params.id]);
    if (user.rows.length === 0) return res.status(404).json({ message: 'User not found.' });
    if (user.rows[0].role === 'Admin') {
      return res.status(403).json({ message: 'Cannot delete admin accounts.' });
    }

    await pool.query('DELETE FROM users WHERE user_id = $1', [req.params.id]);
    await logAction(req.user.user_id, 'User deleted', `${user.rows[0].name} (${user.rows[0].role})`, req.ip);
    res.json({ message: 'User deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/admin/startups
router.get('/startups', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.*, u.name as founder_name, u.email as founder_email,
              (SELECT COUNT(*) FROM startup_ideas WHERE startup_id = s.startup_id) as idea_count,
              (SELECT COUNT(*) FROM ai_reports WHERE startup_id = s.startup_id) as report_count
       FROM startups s JOIN users u ON u.user_id = s.founder_id
       ORDER BY s.created_at DESC`
    );
    res.json({ startups: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/admin/startups/:id
router.delete('/startups/:id', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const startup = await pool.query('SELECT * FROM startups WHERE startup_id = $1', [req.params.id]);
    if (startup.rows.length === 0) return res.status(404).json({ message: 'Startup not found.' });

    await pool.query('DELETE FROM startups WHERE startup_id = $1', [req.params.id]);
    await logAction(req.user.user_id, 'Startup deleted', startup.rows[0].name, req.ip);
    res.json({ message: 'Startup deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/admin/logs
router.get('/logs', authenticate, requireRole('Admin'), async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const result = await pool.query(
      `SELECT al.*, u.name as user_name, u.email as user_email, u.role as user_role
       FROM activity_logs al
       LEFT JOIN users u ON u.user_id = al.user_id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const countR = await pool.query('SELECT COUNT(*) FROM activity_logs');

    res.json({
      logs: result.rows,
      pagination: {
        total: parseInt(countR.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
