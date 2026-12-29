import { db } from "../db/mongo.js";
import type { IFileDoc } from "../interfaces/models/file.interface.js";

export const files = db.collection<IFileDoc>("files");
