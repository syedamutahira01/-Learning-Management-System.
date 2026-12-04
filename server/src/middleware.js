const jwt = require('jsonwebtoken');

exports.auth = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Unauthorized Access' }); }
};
exports.role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Access is denied' });
exports.wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
exports.validate = (schema) => (req, res, next) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Validation failed', details: p.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
  req.body = p.data; next();
};
exports.httpErr = (status, message) => Object.assign(new Error(message), { status });
exports.errorHandler = (err, req, res, next) => {
  if (err.code === '23505') return res.status(409).json({ error: 'Record already exists' });
  if (err.code === '23503') return res.status(400).json({ error: 'Referenced record does not exist or is in use' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' });
};
