import { MongoClient, type Db, type MongoClientOptions } from "mongodb";
import { ApiError } from "./http.js";

type MongoGlobals = typeof globalThis & {
  __rpgAtlasMongoClient?: Promise<MongoClient>;
  __rpgAtlasIndexes?: Promise<void>;
};

const mongoGlobals = globalThis as MongoGlobals;

export async function getDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  const databaseName = process.env.MONGODB_DB;
  if (!uri || !databaseName) {
    throw new ApiError(503, "MongoDB não está configurado neste ambiente.");
  }

  if (!mongoGlobals.__rpgAtlasMongoClient) {
    const options: MongoClientOptions = { serverSelectionTimeoutMS: 10_000 };
    mongoGlobals.__rpgAtlasMongoClient = new MongoClient(uri, options).connect();
  }

  const client = await mongoGlobals.__rpgAtlasMongoClient;
  const database = client.db(databaseName);

  if (!mongoGlobals.__rpgAtlasIndexes) {
    mongoGlobals.__rpgAtlasIndexes = Promise.all([
      database.collection("users").createIndex({ email: 1 }, { unique: true, name: "unique_user_email" }),
    ]).then(() => undefined);
  }

  try {
    await mongoGlobals.__rpgAtlasIndexes;
  } catch (error) {
    mongoGlobals.__rpgAtlasIndexes = undefined;
    throw error;
  }

  return database;
}
