const pool = require('./db');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    console.log('Initializing database schema...');

    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('Founder', 'Mentor', 'Investor', 'Admin')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS mentor_profiles (
        profile_id SERIAL PRIMARY KEY,
        user_id INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
        expertise VARCHAR(150),
        bio TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS investor_profiles (
        profile_id SERIAL PRIMARY KEY,
        user_id INT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
        organization VARCHAR(150),
        interest_area VARCHAR(150),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS startups (
        startup_id SERIAL PRIMARY KEY,
        founder_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        name VARCHAR(150) NOT NULL,
        industry VARCHAR(100),
        stage VARCHAR(20) DEFAULT 'Idea' CHECK (stage IN ('Idea', 'MVP', 'Growth', 'Scaling')),
        description TEXT,
        website VARCHAR(255),
        location VARCHAR(150),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_startups_industry ON startups(industry)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_startups_stage ON startups(stage)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_startups_founder ON startups(founder_id)`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS startup_ideas (
        idea_id SERIAL PRIMARY KEY,
        startup_id INT NOT NULL REFERENCES startups(startup_id) ON DELETE CASCADE,
        problem TEXT NOT NULL,
        solution TEXT NOT NULL,
        target_market TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ai_reports (
        report_id SERIAL PRIMARY KEY,
        startup_id INT NOT NULL REFERENCES startups(startup_id) ON DELETE CASCADE,
        idea_id INT REFERENCES startup_ideas(idea_id) ON DELETE SET NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('SWOT', 'BMC', 'Competitor', 'Health', 'Idea')),
        data TEXT,
        score DECIMAL(5,2),
        generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        task_id SERIAL PRIMARY KEY,
        startup_id INT NOT NULL REFERENCES startups(startup_id) ON DELETE CASCADE,
        title VARCHAR(150) NOT NULL,
        description TEXT,
        status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS milestones (
        milestone_id SERIAL PRIMARY KEY,
        startup_id INT NOT NULL REFERENCES startups(startup_id) ON DELETE CASCADE,
        title VARCHAR(150) NOT NULL,
        target_date DATE,
        status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Achieved')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        doc_id SERIAL PRIMARY KEY,
        startup_id INT NOT NULL REFERENCES startups(startup_id) ON DELETE CASCADE,
        filename VARCHAR(255) NOT NULL,
        original_name VARCHAR(255),
        file_size INT,
        mime_type VARCHAR(100),
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS mentorship_requests (
        req_id SERIAL PRIMARY KEY,
        founder_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        mentor_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        startup_id INT REFERENCES startups(startup_id) ON DELETE CASCADE,
        message TEXT,
        status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
        requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS mentor_feedback (
        feedback_id SERIAL PRIMARY KEY,
        req_id INT NOT NULL REFERENCES mentorship_requests(req_id) ON DELETE CASCADE,
        comments TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS funding_requests (
        fund_id SERIAL PRIMARY KEY,
        startup_id INT NOT NULL REFERENCES startups(startup_id) ON DELETE CASCADE,
        investor_id INT REFERENCES users(user_id) ON DELETE SET NULL,
        amount DECIMAL(12,2),
        message TEXT,
        status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Interested', 'Declined')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        notif_id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
        message VARCHAR(255) NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        log_id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(user_id) ON DELETE SET NULL,
        action VARCHAR(255) NOT NULL,
        details TEXT,
        ip_address VARCHAR(45),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Seed default admin account
    const adminCheck = await client.query(
      "SELECT user_id FROM users WHERE role = 'Admin' LIMIT 1"
    );
    if (adminCheck.rows.length === 0) {
      const hash = await bcrypt.hash('Admin@123', 12);
      await client.query(
        "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)",
        ['Administrator', 'admin@startai.com', hash, 'Admin']
      );
      console.log('Default admin created: admin@startai.com / Admin@123');
    }

    console.log('Database schema initialized successfully.');
  } catch (err) {
    console.error('Database initialization error:', err);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = initializeDatabase;
