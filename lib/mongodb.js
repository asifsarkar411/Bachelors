import { MongoClient } from "mongodb";

const options = {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 10000,
  maxPoolSize: 10,
  minPoolSize: 1,
  maxIdleTimeMS: 60000,
};

let client;
let clientPromise;
let indexesPromise = null;

function getClientPromise() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Please add your MongoDB URI to .env.local");
  }

  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      client = new MongoClient(uri, options);
      global._mongoClientPromise = client.connect();
    }
    return global._mongoClientPromise;
  }

  if (!clientPromise) {
    client = new MongoClient(uri, options);
    clientPromise = client.connect();
  }
  return clientPromise;
}

async function ensureIndexes(db) {
  if (!indexesPromise) {
    indexesPromise = Promise.allSettled([
      db.collection("meals").createIndex({ date: 1, memberId: 1 }, { background: true }),
      db.collection("bajar").createIndex({ date: -1 }, { background: true }),
      db.collection("bajar").createIndex({ date: 1, boughtBy: 1 }, { background: true }),
      db.collection("flat_expenses").createIndex({ year: 1, month: 1, category: 1 }, { background: true }),
      db.collection("users").createIndex({ username: 1 }, { background: true }),
      db.collection("users").createIndex({ status: 1 }, { background: true }),
      db.collection("members").createIndex({ active: 1, createdAt: 1 }, { background: true }),
      db.collection("password_reset_requests").createIndex({ status: 1, createdAt: -1 }, { background: true }),
    ]).catch(() => {});
  }
  return indexesPromise;
}

export async function getDB() {
  const connectedClient = await getClientPromise();
  const db = connectedClient.db("bachelor_flat");
  ensureIndexes(db);
  return db;
}
