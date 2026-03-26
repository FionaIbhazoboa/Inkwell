const express = require('express');
const { db } = require('../db');
const { authMiddleware, writerOnly } = require('../middleware');

const router = express.Router();

function getWorkById(id) {
  return db.prepare(`
    SELECT w.*, u.username, u.avatar_color,
      (SELECT COUNT(*) FROM chapters WHERE work_id = w.id) as chapter_count,
      (SELECT COUNT(*) FROM follows_works WHERE work_id = w.id) as follower_count
    FROM works w JOIN users u ON w.author_id = u.id WHERE w.id = ?
  `).get(id);
}

// Public: get all works
router.get('/', (req, res) => {
  try {
    const { author_id } = req.query;
    let query = `SELECT w.*, u.username, u.avatar_color,
      (SELECT COUNT(*) FROM chapters WHERE work_id = w.id) as chapter_count,
      (SELECT COUNT(*) FROM follows_works WHERE work_id = w.id) as follower_count
      FROM works w JOIN users u ON w.author_id = u.id`;
    if (author_id) query += ' WHERE w.author_id = ?';
    query += ' ORDER BY w.created_at DESC';
    const rows = author_id ? db.prepare(query).all(author_id) : db.prepare(query).all();
    res.json(rows);
  } catch (err) {
    console.error('Works GET / error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Public: get single work
router.get('/:id', (req, res) => {
  try {
    const work = getWorkById(req.params.id);
    if (!work) return res.status(404).json({ error: 'Work not found' });
    res.json(work);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Writer: create work
router.post('/', authMiddleware, writerOnly, (req, res) => {
  try {
    const { title, description, genre, cover_color, status } = req.body;
    if (!title) return res.status(400).json({ error: 'Title required' });
    const result = db.prepare(
      'INSERT INTO works (author_id, title, description, genre, cover_color, status) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(req.user.id, title, description || '', genre || '', cover_color || '#2c2c3e', status || 'ongoing');

    console.log('Work insert result:', result);

    let work = result.lastInsertRowid ? getWorkById(result.lastInsertRowid) : null;
    if (!work) {
      // Fallback: fetch newest work by this author
      work = db.prepare(
        `SELECT w.*, u.username, u.avatar_color,
          (SELECT COUNT(*) FROM chapters WHERE work_id = w.id) as chapter_count,
          (SELECT COUNT(*) FROM follows_works WHERE work_id = w.id) as follower_count
          FROM works w JOIN users u ON w.author_id = u.id WHERE w.author_id = ? ORDER BY w.id DESC LIMIT 1`
      ).get(req.user.id);
    }
    res.json(work || { success: true, title });
  } catch (err) {
    console.error('Works POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Writer: update work
router.put('/:id', authMiddleware, writerOnly, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work) return res.status(404).json({ error: 'Work not found' });
    if (work.author_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    const { title, description, genre, cover_color, status } = req.body;
    db.prepare('UPDATE works SET title=?, description=?, genre=?, cover_color=?, status=? WHERE id=?')
      .run(title || work.title, description ?? work.description, genre ?? work.genre, cover_color ?? work.cover_color, status ?? work.status, req.params.id);
    res.json(getWorkById(req.params.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Writer: delete work
router.delete('/:id', authMiddleware, writerOnly, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work) return res.status(404).json({ error: 'Not found' });
    if (work.author_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    db.prepare('DELETE FROM works WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get chapters list (requires follow of writer + work if not author)
router.get('/:id/chapters', authMiddleware, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work) return res.status(404).json({ error: 'Work not found' });

    if (work.author_id !== req.user.id) {
      const followsWriter = db.prepare('SELECT 1 FROM follows_users WHERE follower_id = ? AND following_id = ?').get(req.user.id, work.author_id);
      const followsWork = db.prepare('SELECT 1 FROM follows_works WHERE user_id = ? AND work_id = ?').get(req.user.id, work.id);
      if (!followsWriter || !followsWork) return res.status(403).json({ error: 'Follow the writer and this work to access chapters', code: 'FOLLOW_REQUIRED' });
    }
    const chapters = db.prepare('SELECT id, title, chapter_number, created_at FROM chapters WHERE work_id = ? ORDER BY chapter_number ASC').all(req.params.id);
    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single chapter content
router.get('/:id/chapters/:chapterId', authMiddleware, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work) return res.status(404).json({ error: 'Work not found' });

    if (work.author_id !== req.user.id) {
      const followsWriter = db.prepare('SELECT 1 FROM follows_users WHERE follower_id = ? AND following_id = ?').get(req.user.id, work.author_id);
      const followsWork = db.prepare('SELECT 1 FROM follows_works WHERE user_id = ? AND work_id = ?').get(req.user.id, work.id);
      if (!followsWriter || !followsWork) return res.status(403).json({ error: 'Follow required', code: 'FOLLOW_REQUIRED' });
    }
    const chapter = db.prepare('SELECT * FROM chapters WHERE id = ? AND work_id = ?').get(req.params.chapterId, req.params.id);
    if (!chapter) return res.status(404).json({ error: 'Chapter not found' });

    const comments = db.prepare(`
      SELECT c.*, u.username, u.avatar_color FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.chapter_id = ? ORDER BY c.created_at ASC
    `).all(chapter.id);

    res.json({ ...chapter, comments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Writer: add chapter
router.post('/:id/chapters', authMiddleware, writerOnly, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work) return res.status(404).json({ error: 'Work not found' });
    if (work.author_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    const { title, content, chapter_number } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content required' });
    const maxRow = db.prepare('SELECT MAX(chapter_number) as m FROM chapters WHERE work_id = ?').get(req.params.id);
    const nextNum = chapter_number || ((maxRow?.m) || 0) + 1;
    const result = db.prepare('INSERT INTO chapters (work_id, title, content, chapter_number) VALUES (?, ?, ?, ?)')
      .run(req.params.id, title, content, nextNum);

    let chapter = result.lastInsertRowid ? db.prepare('SELECT * FROM chapters WHERE id = ?').get(result.lastInsertRowid) : null;
    if (!chapter) {
      chapter = db.prepare('SELECT * FROM chapters WHERE work_id = ? ORDER BY id DESC LIMIT 1').get(req.params.id);
    }
    res.json(chapter || { success: true });
  } catch (err) {
    console.error('Chapter POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Writer: delete chapter
router.delete('/:id/chapters/:chapterId', authMiddleware, writerOnly, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work || work.author_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
    db.prepare('DELETE FROM chapters WHERE id = ? AND work_id = ?').run(req.params.chapterId, req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add comment to chapter
router.post('/:id/chapters/:chapterId/comments', authMiddleware, (req, res) => {
  try {
    const work = db.prepare('SELECT * FROM works WHERE id = ?').get(req.params.id);
    if (!work) return res.status(404).json({ error: 'Not found' });

    if (work.author_id !== req.user.id) {
      const followsWriter = db.prepare('SELECT 1 FROM follows_users WHERE follower_id = ? AND following_id = ?').get(req.user.id, work.author_id);
      const followsWork = db.prepare('SELECT 1 FROM follows_works WHERE user_id = ? AND work_id = ?').get(req.user.id, work.id);
      if (!followsWriter || !followsWork) return res.status(403).json({ error: 'Follow required' });
    }
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Comment cannot be empty' });
    const result = db.prepare('INSERT INTO comments (chapter_id, user_id, content) VALUES (?, ?, ?)')
      .run(req.params.chapterId, req.user.id, content);

    let comment = result.lastInsertRowid
      ? db.prepare('SELECT c.*, u.username, u.avatar_color FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?').get(result.lastInsertRowid)
      : null;
    if (!comment) {
      comment = db.prepare('SELECT c.*, u.username, u.avatar_color FROM comments c JOIN users u ON c.user_id = u.id WHERE c.chapter_id = ? AND c.user_id = ? ORDER BY c.id DESC LIMIT 1')
        .get(req.params.chapterId, req.user.id);
    }
    res.json(comment || { success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
