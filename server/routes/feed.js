const express = require('express');
const { db } = require('../db');
const { authMiddleware, writerOnly } = require('../middleware');

const router = express.Router();

// Public: get all feed posts
router.get('/', (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT fp.*, u.username, u.avatar_color, u.role
      FROM feed_posts fp
      JOIN users u ON fp.author_id = u.id
      ORDER BY fp.created_at DESC
    `).all();
    res.json(posts);
  } catch (err) {
    console.error('Feed GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Public: get single post
router.get('/:id', (req, res) => {
  try {
    const post = db.prepare(`
      SELECT fp.*, u.username, u.avatar_color
      FROM feed_posts fp
      JOIN users u ON fp.author_id = u.id
      WHERE fp.id = ?
    `).get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Writer: create post
router.post('/', authMiddleware, writerOnly, (req, res) => {
  try {
    const { title, content, excerpt } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });
    const result = db.prepare(
      'INSERT INTO feed_posts (author_id, title, content, excerpt) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, title, content, excerpt || content.slice(0, 160));

    console.log('Insert result:', result);

    const post = db.prepare(
      'SELECT fp.*, u.username, u.avatar_color FROM feed_posts fp JOIN users u ON fp.author_id = u.id WHERE fp.id = ?'
    ).get(result.lastInsertRowid);

    if (!post) {
      // Fallback: fetch the most recent post by this author
      const fallback = db.prepare(
        'SELECT fp.*, u.username, u.avatar_color FROM feed_posts fp JOIN users u ON fp.author_id = u.id WHERE fp.author_id = ? ORDER BY fp.id DESC LIMIT 1'
      ).get(req.user.id);
      return res.json(fallback || { success: true });
    }
    res.json(post);
  } catch (err) {
    console.error('Feed POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Writer: delete own post
router.delete('/:id', authMiddleware, writerOnly, (req, res) => {
  try {
    const post = db.prepare('SELECT * FROM feed_posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.author_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    db.prepare('DELETE FROM feed_posts WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
