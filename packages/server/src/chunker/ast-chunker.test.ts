import { describe, expect, it } from "vitest";
import { AstChunker } from "./ast-chunker.js";

const chunker = new AstChunker();

describe("AstChunker", () => {
  it("splits a class into an outline chunk and one chunk per method", async () => {
    const code = `import { hashPassword } from "../utils/hash";

export class UserService {
  async createUser(email: string, password: string) {
    const hash = await hashPassword(password);
    return { email, hash };
  }
}
`;
    const [outline, method, ...others] = await chunker.chunk("src/user.service.ts", code);

    expect(others).toEqual([]);
    expect(outline).toMatchObject({
      symbol: "UserService",
      kind: "class",
      startLine: 3,
      endLine: 8,
    });
    expect(outline?.content).toContain("{ ... }");
    expect(outline?.content).not.toContain("hashPassword");
    expect(method).toMatchObject({
      symbol: "createUser",
      kind: "method",
      parent: "UserService",
      startLine: 4,
      endLine: 7,
      imports: ["../utils/hash"],
    });
    expect(method?.symbols[0]?.qualifiedName).toBe("UserService.createUser");
  });

  it("gives an exported const its own chunk and groups the rest", async () => {
    const code = `import { Router } from "express";
import { UserService } from "../services/user.service";

const service = new UserService();
export const router = Router();

router.post("/users", async (req, res) => {
  const user = await service.createUser(req.body.email, req.body.password);
  res.json(user);
});
`;
    const chunks = await chunker.chunk("src/user.routes.ts", code);

    expect(chunks.map((c) => [c.kind, c.symbol, c.startLine, c.endLine])).toEqual([
      ["module", null, 4, 4],
      ["const", "router", 5, 5],
      ["module", null, 7, 10],
    ]);
    expect(chunks[0]?.symbols[0]?.name).toBe("service");
  });

  it("keeps the JSDoc comment and leaves the body out of the signature", async () => {
    const code = `/** Adds two numbers. */
export const add = (a: number, b: number): number => {
  return a + b;
};
`;
    const [chunk] = await chunker.chunk("src/add.ts", code);

    expect(chunk).toMatchObject({ symbol: "add", kind: "function", startLine: 1, endLine: 4 });
    expect(chunk?.content).toContain("Adds two numbers.");
    expect(chunk?.symbols[0]?.signature).toBe(
      "export const add = (a: number, b: number): number =>",
    );
  });

  it("splits a large function between statements without losing lines", async () => {
    const statement = "  const total = calculateTotal(firstValue, secondValue);";
    const code = ["function big() {", ...Array(200).fill(statement), "}"].join("\n");
    const parts = await chunker.chunk("src/big.ts", code);

    expect(parts.map((p) => p.part)).toEqual([
      { index: 1, total: 3 },
      { index: 2, total: 3 },
      { index: 3, total: 3 },
    ]);
    expect(parts.map((p) => p.content).join("\n")).toBe(code);
    expect(parts[1]?.content.startsWith(statement)).toBe(true);
    expect(parts.map((p) => p.symbols.length)).toEqual([1, 0, 0]);
  });
});
