import "server-only";
import { MongoClient } from "mongodb";

export function mongoConfigured() {
  return /^mongodb(?:\+srv)?:\/\/.+/.test(process.env.MONGODB_URI ?? "");
}

// The driver opens its pool lazily and reconnects after transient failures.
let client: MongoClient | undefined;
export function database() {
  if (!mongoConfigured()) throw new Error("Storage unavailable.");
  client ??= new MongoClient(process.env.MONGODB_URI!, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
    socketTimeoutMS: 8000,
  });
  return client.db(process.env.MONGODB_DB?.trim() || "launchperks");
}

type Saved = { _id: string; ids: string[] };

export async function savedIds(userId: string, change?: { id: string; saved: boolean }) {
  const collection = database().collection<Saved>("saved");
  const filter = { _id: userId };
  const doc = change
    ? await collection.findOneAndUpdate(
        filter,
        change.saved ? { $addToSet: { ids: change.id } } : { $pull: { ids: change.id } },
        { upsert: change.saved, returnDocument: "after" },
      )
    : await collection.findOne(filter);
  return doc?.ids ?? [];
}

type Grant = { _id: string; sessionId: string; eventId: string; grantedAt: Date };
const grants = () => database().collection<Grant>("testPremium");

export async function hasPremium(userId: string) {
  return !!(await grants().findOne({ _id: userId }, { projection: { _id: 1 } }));
}

// One grant per X account. The unique _id plus a single atomic update covers
// concurrent deliveries of the same event and multiple events for one session.
export async function grantPremium(userId: string, sessionId: string, eventId: string) {
  await grants().updateOne(
    { _id: userId },
    { $setOnInsert: { sessionId, eventId, grantedAt: new Date() } },
    { upsert: true },
  );
}
