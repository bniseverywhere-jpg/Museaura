import { mongoStore } from '@/lib/db';
import { adminPage, guard } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const refused = await guard(req);
  if (refused) return refused;
  return new Response(await adminPage(mongoStore), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' } });
}
