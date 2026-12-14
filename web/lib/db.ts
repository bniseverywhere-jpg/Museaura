import { MongoClient, type Db } from 'mongodb';

export const TOPICS = new Set(['concern', 'routine', 'site', 'education', 'packaging', 'other']);
export const TABLES = {
  early_access: ['email', 'submitted_at'],
  feedback: ['topic', 'message', 'submitted_at'],
  suggestions: ['message', 'submitted_at'],
} as const;
export type Table = keyof typeof TABLES;
export type Row = Record<string, unknown>;

export interface Store {
  add(table: Table, doc: Row): Promise<void>;
  list(table: Table): Promise<Row[]>;
}

// MONGODB_URI (default local) goes in web/.env.local; an Atlas "mongodb+srv://..." string works too
let db: Promise<Db> | undefined;
const connect = (): Promise<Db> => {
  db ??= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017', { serverSelectionTimeoutMS: 5000 });
    await client.connect();
    const d = client.db('museaura');
    await d.collection('early_access').createIndex({ email: 1 }, { unique: true });
    return d;
  })();
  db.catch(() => { db = undefined; });   // a failed connect is retried on the next request
  return db;
};

export const mongoStore: Store = {
  async add(table, doc) {
    try { await (await connect()).collection(table).insertOne({ ...doc, submitted_at: new Date() }); }
    catch (e) { if ((e as { code?: number }).code !== 11000) throw e; }   // duplicate email: already on the list
  },
  async list(table) {
    return (await connect()).collection(table).find({}, { projection: { _id: 0 } }).sort({ submitted_at: -1 }).toArray();
  },
};
