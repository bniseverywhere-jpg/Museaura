import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";

type Kind = "early-access" | "feedback";

// MongoDB when MONGODB_URI is set (database "museaura", one collection per kind); otherwise one JSON line per
// submission in web/data/ (git-ignored) so the site still runs locally without a database.
let client: Promise<MongoClient> | undefined;
const collection = async (kind: Kind) => {
  client ??= new MongoClient(process.env.MONGODB_URI!).connect();
  const c = (await client).db(process.env.MONGODB_DB || "museaura").collection(kind);
  if (kind === "early-access") await c.createIndex({ email: 1 }, { unique: true }); // no duplicate sign-ups
  return c;
};

export async function store(kind: Kind, record: Record<string, string>) {
  const doc = { ...record, at: new Date().toISOString() };
  if (process.env.MONGODB_URI) {
    try {
      await (await collection(kind)).insertOne(doc);
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e; // 11000: this email is already on the list, which is fine
    }
    return;
  }
  const dir = path.join(process.cwd(), "data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, `${kind}.jsonl`), JSON.stringify(doc) + "\n");
}

export async function readAll(kind: Kind): Promise<Record<string, string>[]> {
  if (process.env.MONGODB_URI) {
    const docs = await (await collection(kind)).find({}, { projection: { _id: 0 } }).sort({ at: -1 }).toArray();
    return docs as unknown as Record<string, string>[];
  }
  const text = await readFile(path.join(process.cwd(), "data", `${kind}.jsonl`), "utf8").catch(() => "");
  return text.split("\n").filter(Boolean).map((l) => JSON.parse(l)).reverse();
}
