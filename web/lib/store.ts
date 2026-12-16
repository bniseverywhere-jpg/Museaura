import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

// Local-dev storage: one JSON line per submission in web/data/ (git-ignored).
// shortcut: file storage, swap for a real database before going live.
export async function store(kind: "early-access" | "feedback", record: Record<string, string>) {
  const dir = path.join(process.cwd(), "data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, `${kind}.jsonl`), JSON.stringify({ ...record, at: new Date().toISOString() }) + "\n");
}
