// Runs the real server against an in-memory stand-in for MongoDB (same add/list shape), so no database is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, hits } from './server.js';

const rows = { early_access: [], feedback: [], suggestions: [] };
const store = {
  async add(t, doc) { if (t === 'early_access' && rows[t].some(r => r.email === doc.email)) return; rows[t].unshift({ ...doc, submitted_at: new Date() }); },
  async list(t) { return rows[t]; },
};
process.env.MUSEAURA_ADMIN_PASSWORD = 'a-long-test-password';
const server = createServer(store);
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const post = (p, body, headers = { 'content-type': 'application/json' }) => fetch(base + p, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const auth = (pw = 'a-long-test-password') => ({ authorization: 'Basic ' + Buffer.from('admin:' + pw).toString('base64') });
test.after(() => server.close());
test.beforeEach(() => hits.clear());   // the 8-per-minute limit is per address, and every test here comes from one

test('early access: valid, duplicate, invalid, honeypot', async () => {
  assert.equal((await post('/api/early-access', { email: ' Hi@Example.com ' })).status, 200);
  assert.equal((await post('/api/early-access', { email: 'hi@example.com' })).status, 200);
  assert.equal(rows.early_access.length, 1);
  assert.equal(rows.early_access[0].email, 'hi@example.com');
  assert.equal((await post('/api/early-access', { email: 'nope' })).status, 400);
  assert.equal((await post('/api/early-access', { email: 'bot@x.com', website: 'spam' })).status, 200);
  assert.equal(rows.early_access.length, 1);
});

test('feedback and suggestion validate length and topic', async () => {
  assert.equal((await post('/api/feedback', { topic: 'site', message: 'Lovely page, thank you' })).status, 200);
  assert.equal((await post('/api/feedback', { topic: 'bogus', message: 'Lovely page, thank you' })).status, 400);
  assert.equal((await post('/api/feedback', { topic: 'site', message: 'hey' })).status, 400);
  assert.equal((await post('/api/suggestion', { message: 'Add a travel size' })).status, 200);
  assert.equal(rows.feedback.length, 1); assert.equal(rows.suggestions.length, 1);
});

test('the site posts FormData (multipart)', async () => {
  const fd = new FormData(); fd.set('email', 'form@data.com');
  assert.equal((await fetch(base + '/api/early-access', { method: 'POST', body: fd })).status, 200);
  assert.ok(rows.early_access.some(r => r.email === 'form@data.com'));
});

test('bad bodies are refused', async () => {
  assert.equal((await post('/api/early-access', '{oops')).status, 400);
  assert.equal((await post('/api/early-access', { email: 5 })).status, 400);
  assert.equal((await post('/api/early-access', 'x'.repeat(20000))).status, 400);
  assert.equal((await post('/api/nope', {})).status, 404);
});

test('admin needs the password; csv guards formulas', async () => {
  assert.equal((await fetch(base + '/admin')).status, 401);
  assert.equal((await fetch(base + '/admin', { headers: auth('wrong-wrong-wrong') })).status, 401);
  const page = await fetch(base + '/admin', { headers: auth() });
  assert.equal(page.status, 200); assert.match(await page.text(), /hi@example\.com/);
  rows.suggestions.unshift({ message: '=HYPERLINK("x")', submitted_at: new Date() });
  const csv = await (await fetch(base + '/admin/export/suggestions.csv', { headers: auth() })).text();
  assert.ok(csv.includes(`'=HYPERLINK("x")`));
});

test('site files are served; hidden files and traversal are not', async () => {
  assert.equal((await fetch(base + '/new/')).status, 200);
  assert.equal((await fetch(base + '/new/.env')).status, 404);
  assert.equal((await fetch(base + '/.env')).status, 404);
  assert.equal((await fetch(base + '/%2e%2e/serve.py')).status, 404);
});

test('too many posts in a minute get 429', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await post('/api/early-access', { email: `n${i}@x.com` })).status, 200);
  assert.equal((await post('/api/early-access', { email: 'late@x.com' })).status, 429);
});
