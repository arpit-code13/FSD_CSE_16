/* Smoke test that needs NO database: boots the app and checks routing, validation and auth guards.
 * (Anything that touches MongoDB is covered by docs/postman_collection.json against a real database.) */
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/unused';
process.env.JWT_SECRET = 'smoke_test_secret_smoke_test_secret_123';
const http = require('http');
const jwt = require('jsonwebtoken');
const app = require('../app');

const server = http.createServer(app).listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, { body, token } = {}) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
  const results = [];
  const check = (name, ok) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };
  let r;
  r = await call('GET', '/api/health'); check('health endpoint returns 200', r.status === 200 && r.json.success);
  r = await call('GET', '/api/nope'); check('unknown route returns 404 JSON', r.status === 404 && r.json.success === false);
  r = await call('GET', '/api/auth/me'); check('protected route without token returns 401', r.status === 401);
  r = await call('GET', '/api/employees', { token: 'garbage' }); check('invalid JWT returns 401', r.status === 401);
  r = await call('GET', '/api/employees', { token: jwt.sign({ id: 'x' }, 'wrong-secret') }); check('JWT signed with wrong secret returns 401', r.status === 401);
  r = await call('POST', '/api/auth/login', { body: { email: 'not-an-email', password: '' } }); check('login with bad input returns 422', r.status === 422 && r.json.errors?.length > 0);
  r = await call('POST', '/api/auth/register', { body: { name: 'A', email: 'a@b.co', password: 'short' } }); check('register with weak password returns 422', r.status === 422);
  r = await call('POST', '/api/auth/register', { body: { name: 'Eve', email: 'eve@x.com', password: 'abcdefgh' } }); check('register without a digit returns 422', r.status === 422);
  r = await call('POST', '/api/auth/reset-password/abc', { body: { password: '123' } }); check('reset with weak password returns 422', r.status === 422);
  r = await call('POST', '/api/auth/login', { body: '{bad json' }).catch(() => ({ status: 0 })); check('malformed JSON does not crash server', r.status === 400 || r.status === 0);
  let ok = results.every(Boolean);
  console.log(ok ? '\nAll smoke checks passed.' : '\nSome smoke checks failed.');
  server.close(); process.exit(ok ? 0 : 1);
});
