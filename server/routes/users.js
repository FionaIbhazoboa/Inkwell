const express = require('express');
const { db } = require('../db');
const { authMiddleware } = require('../middleware');

const router = express.Router();

// IMPORTANT: specific routes must come before /:id wildcard

// Get all writers/both (public)
router.get('/', (req, res) => {
  try {
    const writers = db.prepare(`
      SELECT u.id, u.username, u.bio, u.avatar_color, u.created_at, u.role,
        (SELECT COUNT(*) FROM follows_users WHERE following_id = u.id) as follower_count,
        (SELECT COUNT(*) FROM works WHERE author_id = u.id) as work_count
      FROM users u WHERE u.role = 'writer' OR u.role = 'both'
      ORDER BY follower_count DESC
    `).all();
    res.json(writers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Update own profile — must be before /:id
router.put('/me/profile', authMiddleware, (req, res) => {
  try {
    const { bio } = req.body;
    db.prepare('UPDATE users SET bio = ? WHERE id = ?').run(bio || '', req.user.id);
    const user = db.prepare('SELECT id, username, email, role, bio, avatar_color FROM users WHERE id = ?').get(req.user.id);
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Follow a work — must be before /:id
router.post('/works/:workId/follow', authMiddleware, (req, res) => {
  try {
    const work = db.prepare('SELECT id FROM works WHERE id = ?').get(req.params.workId);
    if (!work) return res.status(404).json({ error: 'Work not found' });
    db.prepare('INSERT INTO follows_works (user_id, work_id) VALUES (?, ?)').run(req.user.id, req.params.workId);
    res.json({ following: true });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) return res.json({ following: true });
    res.status(500).json({ error: err.message });
  }
});

// Unfollow a work
router.delete('/works/:workId/follow', authMiddleware, (req, res) => {
  try {
    db.prepare('DELETE FROM follows_works WHERE user_id = ? AND work_id = ?').run(req.user.id, req.params.workId);
    res.json({ following: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user profile (public)
router.get('/:id', (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, email, role, bio, avatar_color, created_at FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const follower_count = db.prepare('SELECT COUNT(*) as c FROM follows_users WHERE following_id = ?').get(req.params.id)?.c || 0;
    const following_count = db.prepare('SELECT COUNT(*) as c FROM follows_users WHERE follower_id = ?').get(req.params.id)?.c || 0;
    const post_count = db.prepare('SELECT COUNT(*) as c FROM feed_posts WHERE author_id = ?').get(req.params.id)?.c || 0;
    const work_count = db.prepare('SELECT COUNT(*) as c FROM works WHERE author_id = ?').get(req.params.id)?.c || 0;
    res.json({ ...user, follower_count, following_count, post_count, work_count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Follow a user
router.post('/:id/follow', authMiddleware, (req, res) => {
  try {
    if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: "Can't follow yourself" });
    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
    if (!target) return res.status(404).json({ error: 'User not found' });
    db.prepare('INSERT INTO follows_users (follower_id, following_id) VALUES (?, ?)').run(req.user.id, req.params.id);
    res.json({ following: true });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE')) return res.json({ following: true });
    res.status(500).json({ error: err.message });
  }
});

// Unfollow a user
router.delete('/:id/follow', authMiddleware, (req, res) => {
  try {
    db.prepare('DELETE FROM follows_users WHERE follower_id = ? AND following_id = ?').run(req.user.id, req.params.id);
    res.json({ following: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get follow status
router.get('/:id/follow-status', authMiddleware, (req, res) => {
  try {
    const followsUser = db.prepare('SELECT 1 as found FROM follows_users WHERE follower_id = ? AND following_id = ?').get(req.user.id, req.params.id);
    const followedWorks = db.prepare('SELECT fw.work_id FROM follows_works fw JOIN works w ON fw.work_id = w.id WHERE fw.user_id = ? AND w.author_id = ?').all(req.user.id, req.params.id);
    res.json({ followsUser: !!followsUser, followedWorkIds: followedWorks.map(r => r.work_id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
