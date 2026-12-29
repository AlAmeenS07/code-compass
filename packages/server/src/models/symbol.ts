import { db } from "../db/mongo.js";
import type { ISymbolDoc } from "../interfaces/models/symbol.interface.js";

export const symbols = db.collection<ISymbolDoc>("symbols");
