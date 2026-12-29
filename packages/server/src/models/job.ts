import { db } from "../db/mongo.js";
import type { IJobDoc } from "../interfaces/models/job.interface.js";

export const jobs = db.collection<IJobDoc>("jobs");
