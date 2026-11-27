const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const { authenticate, logAction } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters.'),
    body('role')
      .isIn(['Founder', 'Mentor', 'Investor'])
      .withMessage('Role must be Founder, Mentor, or Investor.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, role } = req.body;

    try {
      // Check if email already exists
      const existing = await pool.query(
        'SELECT user_id FROM users WHERE email = $1',
        [email]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({ message: 'Email already registered.' });
      }

      const hash = await bcrypt.hash(password, 12);
      const result = await pool.query(
        'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING user_id, name, email, role, created_at',
        [name, email, hash, role]
      );

      const user = result.rows[0];

      // Create profile row for Mentor/Investor
      if (role === 'Mentor') {
        await pool.query(
          'INSERT INTO mentor_profiles (user_id) VALUES ($1)',
          [user.user_id]
        );
      } else if (role === 'Investor') {
        await pool.query(
          'INSERT INTO investor_profiles (user_id) VALUES ($1)',
          [user.user_id]
        );
      }

      await logAction(user.user_id, 'Registered', `Role: ${role}`, req.ip);

      const token = jwt.sign(
        { user_id: user.user_id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      res.status(201).json({
        message: 'Registration successful.',
        token,
        user: { user_id: user.user_id, name: user.name, email: user.email, role: user.role },
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ message: 'Server error during registration.' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const result = await pool.query(
        'SELECT user_id, name, email, password, role FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ message: 'Account not found.' });
      }

      const user = result.rows[0];
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.status(401).json({ message: 'Incorrect password.' });
      }

      await logAction(user.user_id, 'Logged in', null, req.ip);

      const token = jwt.sign(
        { user_id: user.user_id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      res.json({
        message: 'Login successful.',
        token,
        user: { user_id: user.user_id, name: user.name, email: user.email, role: user.role },
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ message: 'Server error during login.' });
    }
  }
);

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    let profileData = null;

    if (req.user.role === 'Mentor') {
      const p = await pool.query(
        'SELECT expertise, bio FROM mentor_profiles WHERE user_id = $1',
        [req.user.user_id]
      );
      profileData = p.rows[0] || null;
    } else if (req.user.role === 'Investor') {
      const p = await pool.query(
        'SELECT organization, interest_area FROM investor_profiles WHERE user_id = $1',
        [req.user.user_id]
      );
      profileData = p.rows[0] || null;
    }

    res.json({ user: { ...req.user, profile: profileData } });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req, res) => {
  await logAction(req.user.user_id, 'Logged out', null, req.ip);
  res.json({ message: 'Logged out successfully.' });
});

module.exports = router;
