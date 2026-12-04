process.env.JWT_SECRET = 'test-secret';
const test = require('node:test'), assert = require('node:assert');
const request = require('supertest'), jwt = require('jsonwebtoken');
const app = require('../src/app');
const token = (role) => 'Bearer ' + jwt.sign({ id: 1, role, name: 'T' }, 'test-secret');

test('health endpoint responds', async () => {
  const r = await request(app).get('/api/health');
  assert.equal(r.status, 200);
});
test('protected route rejects missing token with 401', async () => {
  const r = await request(app).get('/api/courses');
  assert.equal(r.status, 401);
  assert.equal(r.body.error, 'Unauthorized Access');
});
test('student cannot access admin users list (403)', async () => {
  const r = await request(app).get('/api/users').set('Authorization', token('student'));
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'Access is denied');
});
test('login validation rejects malformed email (400)', async () => {
  const r = await request(app).post('/api/auth/login').send({ email: 'nope', password: 'x' });
  assert.equal(r.status, 400);
});
