import { db } from "../db/mongo.js";
import type { IReferenceDoc } from "../interfaces/models/reference.interface.js";

export const references = db.collection<IReferenceDoc>("references");
