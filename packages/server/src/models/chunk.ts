import { db } from "../db/mongo.js";
import type { IChunkDoc } from "../interfaces/models/chunk.interface.js";

export const chunks = db.collection<IChunkDoc>("chunks");
