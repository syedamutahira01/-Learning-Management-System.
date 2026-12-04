const router = require('express').Router();
const { z } = require('zod'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const pool = require('../db');
const { auth, wrap, validate, httpErr } = require('../middleware');

const sign = (u) => jwt.sign({ id: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '8h' });
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

router.post('/login', validate(z.object({ email: z.string().email(), password: z.string().min(1) })), wrap(async (req, res) => {
  const { rows: [u] } = await pool.query('SELECT * FROM users WHERE email=$1', [req.body.email.toLowerCase()]);
  if (!u || !(await bcrypt.compare(req.body.password, u.password_hash))) throw httpErr(401, 'Invalid email or password');
  res.json({ token: sign(u), user: pub(u) });
}));

// Public self-registration always creates a student account.
router.post('/register', validate(z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6) })), wrap(async (req, res) => {
  const { rows: [u] } = await pool.query(
    "INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'student') RETURNING *",
    [req.body.name, req.body.email.toLowerCase(), await bcrypt.hash(req.body.password, 10)]);
  res.status(201).json({ token: sign(u), user: pub(u) });
}));

router.get('/me', auth, wrap(async (req, res) => {
  const { rows: [u] } = await pool.query('SELECT * FROM users WHERE id=$1', [req.user.id]);
  if (!u) throw httpErr(401, 'Unauthorized Access');
  res.json(pub(u));
}));

module.exports = router;
