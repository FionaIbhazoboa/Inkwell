const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../db');
const { JWT_SECRET } = require('../middleware');

const router = express.Router();

// RFC 5322-inspired email regex — catches the vast majority of invalid formats
const EMAIL_REGEX = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

router.post('/register', async (req, res) => {
  const { username, email, password, role } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ error: 'All fields required' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (email.length > 254) {
    return res.status(400).json({ error: 'Email address is too long' });
  }
  if (username.length < 3 || username.length > 32) {
    return res.status(400).json({ error: 'Username must be between 3 and 32 characters' });
  }
  if (!/^[a-zA-Z0-9_\-]+$/.test(username)) {
    return res.status(400).json({ error: 'Username can only contain letters, numbers, underscores and hyphens' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (!['reader', 'writer', 'both'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  const hashed = await bcrypt.hash(password, 10);
  const colors = ['#c9a96e', '#7e9e8a', '#8a7eb5', '#b57e7e', '#7e9eb5'];
  const avatar_color = colors[Math.floor(Math.random() * colors.length)];
  try {
    const result = db.prepare(
      'INSERT INTO users (username, email, password, role, avatar_color) VALUES (?, ?, ?, ?, ?)'
    ).run(username, email.toLowerCase().trim(), hashed, role, avatar_color);

    console.log('Register insert result:', result);

    let user = result.lastInsertRowid
      ? db.prepare('SELECT id, username, email, role, bio, avatar_color FROM users WHERE id = ?').get(result.lastInsertRowid)
      : null;
    if (!user) {
      user = db.prepare('SELECT id, username, email, role, bio, avatar_color FROM users WHERE email = ?').get(email.toLowerCase().trim());
    }
    if (!user) return res.status(500).json({ error: 'User created but could not be retrieved' });

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    console.error('Register error:', err.message);
    if (err.message && err.message.toLowerCase().includes('unique')) {
      return res.status(400).json({ error: 'Username or email already taken' });
    }
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    // Normalise email on login too so casing doesn't matter
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: err.message || 'Server error' });
  }
});

module.exports = router;
