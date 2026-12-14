import { TABLES, mongoStore, type Table } from '@/lib/db';
import { csv, guard } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const refused = await guard(req);
  if (refused) return refused;
  const table = (await params).file.replace(/\.csv$/, '');
  if (!(table in TABLES)) return new Response('Unknown table.', { status: 404 });
  return new Response(await csv(table as Table, mongoStore), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="museaura-${table}.csv"`, 'Cache-Control': 'no-store' } });
}
