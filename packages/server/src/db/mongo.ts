import { MongoClient } from "mongodb";
import { env } from "../config/env.js";

const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
export const db = client.db();

export async function connectToMongo(): Promise<void> {
  await client.connect();
  await client.db().command({ ping: 1 });
}

export async function closeMongo(): Promise<void> {
  await client.close();
}
