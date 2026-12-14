import { TOPICS, type Store } from './db.ts';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export type Route = 'early-access' | 'suggestion' | 'feedback';

// shortcut: in-memory per-process rate limit; move to the proxy or a shared store if this runs on several processes
export const hits = new Map<string, number[]>();
export const allowed = (ip: string, limit = 8, windowMs = 60000): boolean => {
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter(t => now - t < windowMs);
  hits.set(ip, [...recent, now]);
  return recent.length < limit;
};

export async function submit(route: Route, data: Record<string, string>, store: Store): Promise<[number, string]> {
  if (data.website) return [200, 'Thank you.'];   // honeypot: people never see this field, bots fill it
  if (route === 'early-access') {
    const email = (data.email ?? '').trim().toLowerCase();
    if (email.length > 254 || !EMAIL.test(email)) return [400, 'Enter a valid email address.'];
    await store.add('early_access', { email });
    return [200, 'You’re on the list. We’ll write when there’s something real to share.'];
  }
  const message = (data.message ?? '').trim();
  if (route === 'suggestion') {
    if (message.length < 5 || message.length > 1000) return [400, 'Write between 5 and 1,000 characters.'];
    await store.add('suggestions', { message });
    return [200, 'Noted in the journal. Thank you for the idea.'];
  }
  if (!TOPICS.has(data.topic) || message.length < 5 || message.length > 1500) return [400, 'Choose a topic and enter between 5 and 1,500 characters.'];
  await store.add('feedback', { topic: data.topic, message });
  return [200, 'Saved. Thank you, we read every note.'];
}

// JSON or FormData (the site posts FormData); only flat string fields, 16 KB at most
export async function readForm(req: Request): Promise<Record<string, string>> {
  const type = (req.headers.get('content-type') ?? '').split(';')[0].trim();
  if (!['application/json', 'multipart/form-data'].includes(type)) throw new Error('type');
  const raw = await req.arrayBuffer();
  if (!raw.byteLength || raw.byteLength > 16384) throw new Error('size');
  const data: unknown = type === 'application/json'
    ? JSON.parse(new TextDecoder().decode(raw))
    : Object.fromEntries(await new Response(raw, { headers: { 'content-type': req.headers.get('content-type')! } }).formData());
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.values(data).some(v => typeof v !== 'string')) throw new Error('shape');
  return data as Record<string, string>;
}

export async function handle(req: Request, route: Route, store: Store): Promise<Response> {
  const reply = (code: number, message: string) => Response.json({ message }, { status: code, headers: { 'Cache-Control': 'no-store' } });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  if (!allowed(ip)) return reply(429, 'That’s a lot of notes at once. Please try again in a minute.');
  let data: Record<string, string>;
  try { data = await readForm(req); } catch { return reply(400, 'The submission could not be read.'); }
  try { const [code, message] = await submit(route, data, store); return reply(code, message); }
  catch (e) { console.error((e as Error).message); return reply(503, 'Couldn’t save your entry. Please try again.'); }
}
