const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'inkwell-secret-key-change-in-production';

function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(403).json({ error: 'Invalid token' });
  }
}

function writerOnly(req, res, next) {
  if (req.user.role !== 'writer' && req.user.role !== 'both') {
    return res.status(403).json({ error: 'Writer access required' });
  }
  next();
}

module.exports = { authMiddleware, writerOnly, JWT_SECRET };
