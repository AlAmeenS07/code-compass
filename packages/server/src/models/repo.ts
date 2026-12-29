import { db } from "../db/mongo.js";
import type { IRepoDoc } from "../interfaces/models/repo.interface.js";

export const repos = db.collection<IRepoDoc>("repos");
