import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";

type Kind = "early-access" | "feedback";

// MongoDB when MONGODB_URI is set (database "museaura", collections early_access and feedback, the same ones the
// earlier site used so existing sign-ups carry over); otherwise one JSON line per
// submission in web/data/ (git-ignored) so the site still runs locally without a database.
let client: Promise<MongoClient> | undefined;
const collection = async (kind: Kind) => {
  client ??= new MongoClient(process.env.MONGODB_URI!).connect();
  const c = (await client).db("museaura").collection(kind.replace("-", "_"));
  if (kind === "early-access") await c.createIndex({ email: 1 }, { unique: true }); // no duplicate sign-ups
  return c;
};

export async function store(kind: Kind, record: Record<string, string>) {
  const doc = { ...record, at: new Date().toISOString() };
  if (process.env.MONGODB_URI) {
    try {
      const { at, ...rest } = doc;
      await (await collection(kind)).insertOne({ ...rest, submitted_at: new Date(at) });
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
    const docs = await (await collection(kind)).find({}, { projection: { _id: 0 } }).sort({ submitted_at: -1 }).toArray();
    return docs.map(({ submitted_at, ...d }) => ({ ...d, at: submitted_at instanceof Date ? submitted_at.toISOString() : String(submitted_at ?? "") })) as unknown as Record<string, string>[];
  }
  const text = await readFile(path.join(process.cwd(), "data", `${kind}.jsonl`), "utf8").catch(() => "");
  return text.split("\n").filter(Boolean).map((l) => JSON.parse(l)).reverse();
}
