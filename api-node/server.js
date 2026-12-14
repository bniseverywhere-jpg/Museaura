// museaura backend in Node.js with MongoDB: serves the site (../public), takes the three public forms and
// shows them on a password-protected admin page (with CSV downloads). Same URLs as serve.py, so the site needs no change.
//   MONGODB_URI              default mongodb://127.0.0.1:27017   (an Atlas "mongodb+srv://..." string works too)
//   MUSEAURA_ADMIN_PASSWORD  12+ characters, or /admin stays off
//   PORT                     default 8780
// All three are read from ../.env (never served; hidden files are refused).
import http from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* no .env: use the real environment */ }

export const TOPICS = new Set(['concern', 'routine', 'site', 'education', 'packaging', 'other']);
export const TABLES = { early_access: ['email', 'submitted_at'], feedback: ['topic', 'message', 'submitted_at'], suggestions: ['message', 'submitted_at'] };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.glb': 'model/gltf-binary' };

// ---------- the database ----------
export async function mongoStore(uri, dbName = 'museaura') {
  const { MongoClient } = await import('mongodb');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db(dbName);
  await db.collection('early_access').createIndex({ email: 1 }, { unique: true });
  return {
    async add(table, doc) {
      try { await db.collection(table).insertOne({ ...doc, submitted_at: new Date() }); }
      catch (e) { if (e.code !== 11000) throw e; }          // duplicate email: already on the list
    },
    list: table => db.collection(table).find({}, { projection: { _id: 0 } }).sort({ submitted_at: -1 }).toArray(),
    close: () => client.close(),
  };
}

// ---------- the forms ----------
// shortcut: in-memory per-process rate limit; move to the proxy or a shared store if this runs on several processes
export const hits = new Map();
const allowed = (ip, limit = 8, windowMs = 60000) => {
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter(t => now - t < windowMs);
  hits.set(ip, [...recent, now]);
  return recent.length < limit;
};

// returns [status, message]
export async function submit(route, data, store) {
  if (data.website) return [200, 'Thank you.'];              // honeypot: people never see this field, bots fill it
  if (route === '/api/early-access') {
    const email = (data.email ?? '').trim().toLowerCase();
    if (email.length > 254 || !EMAIL.test(email)) return [400, 'Enter a valid email address.'];
    await store.add('early_access', { email });
    return [200, 'You’re on the list. We’ll write when there’s something real to share.'];
  }
  if (route === '/api/suggestion') {
    const message = (data.message ?? '').trim();
    if (message.length < 5 || message.length > 1000) return [400, 'Write between 5 and 1,000 characters.'];
    await store.add('suggestions', { message });
    return [200, 'Noted in the journal. Thank you for the idea.'];
  }
  const message = (data.message ?? '').trim();
  if (!TOPICS.has(data.topic) || message.length < 5 || message.length > 1500) return [400, 'Choose a topic and enter between 5 and 1,500 characters.'];
  await store.add('feedback', { topic: data.topic, message });
  return [200, 'Saved. Thank you, we read every note.'];
}

async function readBody(req, max = 16384) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > max) throw new Error('too big'); chunks.push(c); }
  return Buffer.concat(chunks);
}

async function parseForm(req) {
  const type = (req.headers['content-type'] ?? '').split(';')[0].trim();
  if (!['application/json', 'multipart/form-data'].includes(type)) throw new Error('type');
  const raw = await readBody(req);
  if (!raw.length) throw new Error('empty');
  let data;
  if (type === 'application/json') data = JSON.parse(raw);
  else data = Object.fromEntries(await new Response(raw, { headers: { 'content-type': req.headers['content-type'] } }).formData());   // the site posts FormData
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.values(data).some(v => typeof v !== 'string')) throw new Error('shape');
  return data;
}

// ---------- admin ----------
const digest = s => createHash('sha256').update(s).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cell = v => (v instanceof Date ? v.toISOString() : String(v ?? ''));
const csvCell = v => { const s = cell(v); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : `"${s.replaceAll('"', '""')}"`; };   // stop spreadsheet formula injection

async function authorised(req, res) {
  const password = process.env.MUSEAURA_ADMIN_PASSWORD ?? '';
  if (password.length < 12) { send(res, 503, 'Admin is off. Set MUSEAURA_ADMIN_PASSWORD (12+ characters) and restart.', 'text/plain; charset=utf-8'); return false; }
  const header = req.headers.authorization ?? '';
  const [user, ...rest] = header.startsWith('Basic ') ? Buffer.from(header.slice(6), 'base64').toString().split(':') : [''];
  if (same(user, 'admin') & same(rest.join(':'), password)) return true;
  await new Promise(r => setTimeout(r, 500));                // slow down guessing
  send(res, 401, 'Sign in required.', 'text/plain; charset=utf-8', { 'WWW-Authenticate': 'Basic realm="museaura admin", charset="UTF-8"' });
  return false;
}

async function adminPage(store) {
  const parts = [];
  for (const [table, cols] of Object.entries(TABLES)) {
    const rows = await store.list(table);
    const body = rows.map(r => `<tr>${cols.map(c => `<td>${esc(cell(r[c]))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}">Nothing yet.</td></tr>`;
    parts.push(`<section><h2>${table.replace('_', ' ')} <span>${rows.length}</span></h2><a href="/admin/export/${table}.csv">Download CSV</a><table><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr>${body}</table></section>`);
  }
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>museaura admin</title>
<style>body{margin:0;padding:32px 20px;background:#F8F5EF;color:#39343D;font:15px/1.5 system-ui,sans-serif}h1{font:500 32px Georgia,serif;margin:0 0 24px}
section{background:#fff;border:1px solid #E6DFE9;border-radius:8px;padding:20px;margin:0 0 20px;overflow-x:auto}h2{margin:0 0 8px;font-size:18px;text-transform:capitalize}
h2 span{color:#987C99;font-weight:500}a{color:#6E5872}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{text-align:left;padding:8px;border-top:1px solid #EEE8F0;vertical-align:top}
th{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#6E5872}td{white-space:pre-wrap}</style><h1>museaura submissions</h1>${parts.join('')}`;
}

// ---------- http ----------
function send(res, code, body, type, extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', ...extra });
  res.end(body);
}
const reply = (res, code, message) => send(res, code, JSON.stringify({ message }), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store' });

async function serveFile(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return send(res, 400, 'Bad request.', 'text/plain'); }
  if (rel.split('/').some(p => p.startsWith('.') || p.includes('\0'))) return send(res, 404, 'Not found.', 'text/plain');   // never serve hidden files such as .env
  const base = path.join(ROOT, 'public');
  let file = path.join(base, rel);
  if (!file.startsWith(base + path.sep) && file !== base) return send(res, 404, 'Not found.', 'text/plain');
  try {
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) { res.writeHead(301, { Location: pathname + '/' }); return res.end(); }
      file = path.join(file, 'index.html');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { send(res, 404, 'Not found.', 'text/plain'); }
}

export function createServer(store) {
  return http.createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://x');
      const route = pathname.replace(/\/+$/, '') || '/';
      if (req.method === 'POST') {
        if (!['/api/feedback', '/api/early-access', '/api/suggestion'].includes(route)) return reply(res, 404, 'This form could not be found.');
        if (!allowed(req.socket.remoteAddress)) return reply(res, 429, 'That’s a lot of notes at once. Please try again in a minute.');
        let data;
        try { data = await parseForm(req); } catch { return reply(res, 400, 'The submission could not be read.'); }
        try { const [code, message] = await submit(route, data, store); return reply(res, code, message); }
        catch (e) { console.error(e.message); return reply(res, 503, 'Couldn’t save your entry. Please try again.'); }
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed.', 'text/plain');
      if (route === '/admin') return (await authorised(req, res)) ? send(res, 200, await adminPage(store), 'text/html; charset=utf-8', { 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' }) : undefined;
      const m = route.match(/^\/admin\/export\/(\w+)\.csv$/);
      if (m) {
        if (!(await authorised(req, res))) return;
        if (!(m[1] in TABLES)) return send(res, 404, 'Unknown table.', 'text/plain');
        const cols = TABLES[m[1]], rows = await store.list(m[1]);
        const csv = '﻿' + [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
        return send(res, 200, csv, 'text/csv; charset=utf-8', { 'Content-Disposition': `attachment; filename="museaura-${m[1]}.csv"`, 'Cache-Control': 'no-store' });
      }
      await serveFile(req, res, pathname);
    } catch (e) { console.error(e); if (!res.headersSent) send(res, 500, 'Something went wrong.', 'text/plain'); }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017', port = Number(process.env.PORT) || 8780;
  let store;
  try { store = await mongoStore(uri); }
  catch (e) { console.error(`Could not reach MongoDB at ${uri.replace(/\/\/[^@/]*@/, '//***@')}\n${e.message}\nStart MongoDB, or set MONGODB_URI in .env (an Atlas connection string works).`); process.exit(1); }
  createServer(store).listen(port, '127.0.0.1', () => console.log(`museaura (Node + MongoDB) on http://127.0.0.1:${port}  ·  admin: /admin`));
}
