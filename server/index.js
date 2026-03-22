const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// GET /api/todos — all active items
app.get('/api/todos', (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM todos WHERE completed_at IS NULL ORDER BY display_order ASC'
  ).all();
  res.json(rows);
});

// GET /api/todos/completed — MUST come before /:id
app.get('/api/todos/completed', (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM todos WHERE completed_at IS NOT NULL ORDER BY completed_at DESC'
  ).all();
  res.json(rows);
});

// POST /api/todos — create new item
app.post('/api/todos', (req, res) => {
  const { title, priority = 'normal' } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const now = new Date().toISOString();

  // Place at bottom of its priority column
  const maxRow = db.prepare(
    'SELECT MAX(display_order) as max_order FROM todos WHERE priority = ? AND completed_at IS NULL'
  ).get(priority);
  const display_order = (maxRow.max_order ?? 0) + 1;

  const result = db.prepare(
    'INSERT INTO todos (title, priority, display_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  ).run(title.trim(), priority, display_order, now, now);

  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(row);
});

// PATCH /api/todos/:id — update any subset of fields
app.patch('/api/todos/:id', (req, res) => {
  const { id } = req.params;
  const allowed = ['title', 'priority', 'display_order', 'completed_at'];
  const fields = Object.keys(req.body).filter(k => allowed.includes(k));

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  const now = new Date().toISOString();
  const setClauses = [...fields.map(f => `${f} = ?`), 'updated_at = ?'].join(', ');
  const values = [...fields.map(f => req.body[f]), now, id];

  db.prepare(`UPDATE todos SET ${setClauses} WHERE id = ?`).run(...values);

  const row = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

// DELETE /api/todos/:id
app.delete('/api/todos/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM todos WHERE id = ?').run(id);
  res.json({ success: true });
});

// Serve built React app in production
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
  // SPA fallback — must come after API routes
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
