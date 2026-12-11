import { MongoClient } from "mongodb";

const COLLECTIONS = [
  "users", "departments", "shifts", "zones", "employees", "attendance", "leaves",
  "cameras", "recordings", "aiModels", "aiEvents", "incidents", "visitors", "machines",
  "productionLogs", "downtimeLogs", "notifications", "auditLogs", "roles", "systemSettings",
];

let clientPromise;

async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing. Add your MongoDB connection string to Web/.env.local.");
  if (!clientPromise) {
    const client = new MongoClient(uri);
    clientPromise = client.connect().catch((error) => {
      clientPromise = null;
      throw error;
    });
  }
  return (await clientPromise).db(process.env.MONGODB_DB || "industriq");
}

export async function getDb() {
  const db = await getDatabase();
  const entries = await Promise.all(COLLECTIONS.map(async (name) => {
    if (name === "systemSettings") {
      const doc = await db.collection(name).findOne({ _id: "global" });
      if (!doc) return [name, {}];
      const { _id, ...settings } = doc;
      return [name, settings];
    }
    const items = await db.collection(name).find({}).toArray();
    return [name, items.map(({ _id, ...item }) => item)];
  }));
  return Object.fromEntries(entries);
}

export async function saveSystemSettings(settings) {
  const db = await getDatabase();
  await db.collection("systemSettings").replaceOne(
    { _id: "global" }, { _id: "global", ...settings }, { upsert: true }
  );
  return settings;
}

export async function markAllRead(collectionName) {
  const db = await getDatabase();
  await db.collection(collectionName).updateMany({}, { $set: { read: true } });
  return getCollection(collectionName);
}

export async function getCollection(name) {
  const db = await getDatabase();
  return db.collection(name).find({}).toArray();
}

export async function addRecord(collectionName, record) {
  const db = await getDatabase();
  await db.collection(collectionName).insertOne({ _id: record.id, ...record });
  return record;
}

export async function updateRecord(collectionName, id, patch) {
  const db = await getDatabase();
  const result = await db.collection(collectionName).findOneAndUpdate(
    { _id: id }, { $set: patch }, { returnDocument: "after", includeResultMetadata: false }
  );
  if (!result) return null;
  const { _id, ...record } = result;
  return record;
}

export async function deleteRecord(collectionName, id) {
  const db = await getDatabase();
  const result = await db.collection(collectionName).deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function appendAudit({ actor = "System", role = "System", action, module, ip = "" }) {
  const now = new Date();
  return addRecord("auditLogs", {
    id: `aud-${Date.now()}`,
    actor,
    role,
    action,
    module,
    timestamp: now.toISOString().replace("T", " ").slice(0, 19),
    ip,
  });
}
