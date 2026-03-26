const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'inkwell.db');

let _db = null;

function getDb() {
  if (!_db) throw new Error('Database not initialized. Call initDb() first.');
  return _db;
}

async function initDb() {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _db = new SQL.Database(fileBuffer);
  } else {
    _db = new SQL.Database();
  }

  createSchema();
  persist();
  return _db;
}

function persist() {
  if (!_db) return;
  try {
    const data = _db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  } catch (e) {
    console.error('DB persist error:', e.message);
  }
}

function createSchema() {
  _db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'reader',
      bio TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#c9a96e',
      created_at DATETIME DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS feed_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      excerpt TEXT DEFAULT '',
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS works (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      genre TEXT DEFAULT '',
      cover_color TEXT DEFAULT '#2c2c3e',
      status TEXT DEFAULT 'ongoing',
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      chapter_number INTEGER NOT NULL,
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS follows_users (
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT (datetime('now')),
      PRIMARY KEY (follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS follows_works (
      user_id INTEGER NOT NULL,
      work_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, work_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chapter_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT (datetime('now')),
      FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
}

// Proxy that mirrors the better-sqlite3 synchronous API (prepare/get/all/run)
// so all route files work without modification
const db = new Proxy({}, {
  get(_, method) {
    if (method === 'prepare') {
      return (sql) => ({
        get(...params) {
          const flat = params.flat().filter(p => p !== undefined);
          const stmt = getDb().prepare(sql);
          if (flat.length) stmt.bind(flat);
          const row = stmt.step() ? stmt.getAsObject() : undefined;
          stmt.free();
          return row;
        },
        all(...params) {
          const flat = params.flat().filter(p => p !== undefined);
          const results = [];
          const stmt = getDb().prepare(sql);
          if (flat.length) stmt.bind(flat);
          while (stmt.step()) results.push(stmt.getAsObject());
          stmt.free();
          return results;
        },
        run(...params) {
          const flat = params.flat().filter(p => p !== undefined);
          // Use run() for write statements — it returns immediately
          getDb().run(sql, flat.length ? flat : undefined);
          // Grab rowid BEFORE persisting (persist does export which is read-only)
          const rowidResult = getDb().exec('SELECT last_insert_rowid()');
          const rowid = rowidResult[0]?.values[0][0] ?? null;
          const changes = getDb().getRowsModified();
          persist();
          return { lastInsertRowid: rowid, changes };
        },
      });
    }
    if (method === 'exec') return (sql) => { getDb().run(sql); persist(); };
    return undefined;
  }
});

module.exports = { db, initDb };
