import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const body = readFileSync(join(process.cwd(), 'content', 'body.html'), 'utf-8');

// shortcut: the page markup is served as one HTML block, not split into components; split it when the page starts changing a lot
export default function Home() {
  return <div dangerouslySetInnerHTML={{ __html: body }} />;
}
