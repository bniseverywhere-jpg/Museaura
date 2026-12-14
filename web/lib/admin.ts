import { createHash, timingSafeEqual } from 'node:crypto';
import { TABLES, type Store, type Table } from './db.ts';

const digest = (s: string) => createHash('sha256').update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const cell = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ''));
const csvCell = (v: unknown) => { const s = cell(v); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : `"${s.replaceAll('"', '""')}"`; };   // stop spreadsheet formula injection

// Basic auth: user "admin", password MUSEAURA_ADMIN_PASSWORD (12+ characters, or /admin stays off). Returns a Response when refused.
export async function guard(req: Request): Promise<Response | null> {
  const password = process.env.MUSEAURA_ADMIN_PASSWORD ?? '';
  if (password.length < 12) return new Response('Admin is off. Set MUSEAURA_ADMIN_PASSWORD (12+ characters) and restart.', { status: 503 });
  const header = req.headers.get('authorization') ?? '';
  const [user, ...rest] = header.startsWith('Basic ') ? Buffer.from(header.slice(6), 'base64').toString().split(':') : [''];
  if (same(user, 'admin') && same(rest.join(':'), password)) return null;
  await new Promise(r => setTimeout(r, 500));   // slow down guessing
  return new Response('Sign in required.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="museaura admin", charset="UTF-8"' } });
}

export async function adminPage(store: Store): Promise<string> {
  const parts: string[] = [];
  for (const [table, cols] of Object.entries(TABLES)) {
    const rows = await store.list(table as Table);
    const body = rows.map(r => `<tr>${cols.map(c => `<td>${esc(cell(r[c]))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}">Nothing yet.</td></tr>`;
    parts.push(`<section><h2>${table.replace('_', ' ')} <span>${rows.length}</span></h2><a href="/admin/export/${table}.csv">Download CSV</a><table><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr>${body}</table></section>`);
  }
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>museaura admin</title>
<style>body{margin:0;padding:32px 20px;background:#F8F5EF;color:#39343D;font:15px/1.5 system-ui,sans-serif}h1{font:500 32px Georgia,serif;margin:0 0 24px}
section{background:#fff;border:1px solid #E6DFE9;border-radius:8px;padding:20px;margin:0 0 20px;overflow-x:auto}h2{margin:0 0 8px;font-size:18px;text-transform:capitalize}
h2 span{color:#987C99;font-weight:500}a{color:#6E5872}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{text-align:left;padding:8px;border-top:1px solid #EEE8F0;vertical-align:top}
th{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#6E5872}td{white-space:pre-wrap}</style><h1>museaura submissions</h1>${parts.join('')}`;
}

export async function csv(table: Table, store: Store): Promise<string> {
  const cols = TABLES[table], rows = await store.list(table);
  return '﻿' + [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
}
