import "server-only";
import { MongoClient } from "mongodb";
import { del, get, list, put } from "@vercel/blob";

function hosted() {
  return !!process.env.BLOB_READ_WRITE_TOKEN && !mongoConfigured();
}
function folder(userId: string) {
  if (!/^\d{1,24}$/.test(userId)) throw Error("Invalid account");
  return "launchperks/v1/" + userId + "/";
}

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
  if (hosted()) {
    const prefix = folder(userId) + "saved/";
    if (change) {
      if (!/^[a-z0-9-]+$/.test(change.id)) throw Error("Invalid offer");
      const path = prefix + change.id;
      if (change.saved) await put(path, "1", {access:"private", addRandomSuffix:false, allowOverwrite:true});
      else await del(path);
    }
    return (await list({prefix})).blobs.map(b => b.pathname.slice(prefix.length));
  }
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
  if (hosted()) {
    const result = await get(folder(userId) + "test-premium.json", {access:"private", useCache:false});
    if (!result || result.statusCode !== 200) return false;
    const grant = await new Response(result.stream).json();
    return grant._id === userId && /^cs_test_/.test(grant.sessionId);
  }
  return !!(await grants().findOne({ _id: userId }, { projection: { _id: 1 } }));
}

// One grant per X account. The unique _id plus a single atomic update covers
// concurrent deliveries of the same event and multiple events for one session.
export async function grantPremium(userId: string, sessionId: string, eventId: string) {
  if (hosted()) {
    try {
      await put(folder(userId) + "test-premium.json",
        JSON.stringify({_id:userId, sessionId, eventId, grantedAt:new Date()}),
        {access:"private",addRandomSuffix:false,allowOverwrite:false,contentType:"application/json"});
    } catch (err) {
      if (!(await hasPremium(userId))) throw err;
    }
    return;
  }
  await grants().updateOne(
    { _id: userId },
    { $setOnInsert: { sessionId, eventId, grantedAt: new Date() } },
    { upsert: true },
  );
}
