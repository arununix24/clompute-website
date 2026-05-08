const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

module.exports = (db) => {
  const router = express.Router();

  // Login
  router.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'clompute-jwt-secret-2024',
      { expiresIn: '24h' }
    );

    // Store session
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO sessions (session_token, user_id, expires_at) VALUES (?, ?, ?)').run(sessionToken, user.id, expiresAt);

    res.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  });

  // Logout
  router.post('/logout', (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'clompute-jwt-secret-2024');
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(decoded.id);
      } catch (e) {
        // Token invalid, ignore
      }
    }
    res.json({ success: true });
  });

  // Verify token
  router.get('/verify', (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ authenticated: false });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'clompute-jwt-secret-2024');
      const session = db.prepare('SELECT * FROM sessions WHERE session_token = ? AND expires_at > datetime("now")').get(token);
      
      if (!session) {
        return res.status(401).json({ authenticated: false });
      }

      const user = db.prepare('SELECT id, username, email FROM users WHERE id = ?').get(decoded.id);
      res.json({ authenticated: true, user });
    } catch (e) {
      res.status(401).json({ authenticated: false });
    }
  });

  return router;
};