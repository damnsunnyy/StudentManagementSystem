import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.ADMIN_PASSWORD = 'TestAdmin123';
process.env.USER_PASSWORD = '';
process.env.AUTH_SECRET = 'test-only-secret-for-nexacampus-api-tests-123456789';
const { app } = await import('./index.js');
let server;
let baseUrl;
let adminToken;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const login = await fetch(`${baseUrl}/auth/demo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'admin' }) });
  assert.equal(login.status, 200);
  adminToken = (await login.json()).token;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('health endpoint reports that MongoDB is offline in an unconfigured test process', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'unavailable', database: 'offline' });
});

test('student update rejects malformed IDs before accessing the database', async () => {
  const response = await fetch(`${baseUrl}/students/not-an-id`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ name: 'Alex Morgan' }),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Invalid student ID.');
});

test('student create rejects a non-object JSON body', async () => {
  const response = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify(['not', 'a', 'record']),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Request body must be a JSON object.');
});

test('student create returns a clear error for malformed JSON', async () => {
  const response = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: '{invalid json',
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).message, 'Request body contains invalid JSON.');
});

test('demo user login is unavailable until a non-placeholder password is configured', async () => {
  const response = await fetch(`${baseUrl}/auth/demo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'user' }),
  });
  assert.equal(response.status, 404);
});

test('API sends browser security headers', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
});

test('API CORS allows the configured local frontend and rejects other origins', async () => {
  const allowed = await fetch(`${baseUrl}/health`, { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');

  const rejected = await fetch(`${baseUrl}/health`, { headers: { Origin: 'https://untrusted.example' } });
  assert.equal(rejected.headers.get('access-control-allow-origin'), null);
});
