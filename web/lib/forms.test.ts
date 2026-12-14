// The form rules against an in-memory stand-in for MongoDB (same add/list shape), so no database is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, hits } from './forms.ts';
import { csv, guard } from './admin.ts';
import type { Store, Row, Table } from './db.ts';

const rows: Record<string, Row[]> = { early_access: [], feedback: [], suggestions: [] };
const store: Store = {
  async add(t: Table, doc) { if (t === 'early_access' && rows[t].some(r => r.email === doc.email)) return; rows[t].unshift({ ...doc, submitted_at: new Date() }); },
  async list(t: Table) { return rows[t]; },
};
const post = (route: 'early-access' | 'suggestion' | 'feedback', body: unknown, type = 'application/json') =>
  handle(new Request('http://x/api', { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) }), route, store);
test.beforeEach(() => hits.clear());

test('early access: valid, duplicate, invalid, honeypot', async () => {
  assert.equal((await post('early-access', { email: ' Hi@Example.com ' })).status, 200);
  assert.equal((await post('early-access', { email: 'hi@example.com' })).status, 200);
  assert.equal(rows.early_access.length, 1);
  assert.equal((await post('early-access', { email: 'nope' })).status, 400);
  assert.equal((await post('early-access', { email: 'bot@x.com', website: 'spam' })).status, 200);
  assert.equal(rows.early_access.length, 1);
});

test('feedback and suggestion validate length and topic', async () => {
  assert.equal((await post('feedback', { topic: 'site', message: 'Lovely page, thank you' })).status, 200);
  assert.equal((await post('feedback', { topic: 'bogus', message: 'Lovely page, thank you' })).status, 400);
  assert.equal((await post('feedback', { topic: 'site', message: 'hey' })).status, 400);
  assert.equal((await post('suggestion', { message: 'Add a travel size' })).status, 200);
});

test('FormData and bad bodies', async () => {
  const fd = new FormData(); fd.set('email', 'form@data.com');
  assert.equal((await handle(new Request('http://x/api', { method: 'POST', body: fd }), 'early-access', store)).status, 200);
  assert.equal((await post('early-access', '{oops')).status, 400);
  assert.equal((await post('early-access', { email: 5 })).status, 400);
  assert.equal((await post('early-access', 'x'.repeat(20000))).status, 400);
});

test('rate limit: the 9th post in a minute gets 429', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await post('early-access', { email: `n${i}@x.com` })).status, 200);
  assert.equal((await post('early-access', { email: 'late@x.com' })).status, 429);
});

test('admin needs the password; csv guards formulas', async () => {
  process.env.MUSEAURA_ADMIN_PASSWORD = 'a-long-test-password';
  const req = (pw?: string) => new Request('http://x/admin', { headers: pw ? { authorization: 'Basic ' + Buffer.from('admin:' + pw).toString('base64') } : {} });
  assert.equal((await guard(req()))?.status, 401);
  assert.equal((await guard(req('a-long-test-password')))?.status, undefined);
  rows.suggestions.unshift({ message: '=HYPERLINK("x")', submitted_at: new Date() });
  assert.ok((await csv('suggestions', store)).includes(`'=HYPERLINK("x")`));
  process.env.MUSEAURA_ADMIN_PASSWORD = 'short';
  assert.equal((await guard(req('short')))?.status, 503);
});
