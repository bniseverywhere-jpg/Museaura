import { mongoStore } from '@/lib/db';
import { handle } from '@/lib/forms';

export const dynamic = 'force-dynamic';
export const POST = (req: Request) => handle(req, 'early-access', mongoStore);
