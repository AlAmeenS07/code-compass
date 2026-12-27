import { describe, expect, it } from "vitest";
import { AstReferenceFinder } from "./ast-reference-finder.js";

describe("AstReferenceFinder", () => {
  it("finds where known names are used, but not where they are defined", () => {
    const code = `import { hashPassword } from "../utils/hash";

export class UserService {
  async createUser(email: string, password: string) {
    const hash = await hashPassword(password);
    return { email, hash };
  }
}
`;
    const knownNames = new Set(["hashPassword", "UserService", "createUser"]);
    const references = new AstReferenceFinder().find("src/user.service.ts", code, knownNames);

    expect(references).toEqual([
      { name: "hashPassword", line: 1, column: 10, usage: "import", enclosingSymbol: null },
      {
        name: "hashPassword",
        line: 5,
        column: 24,
        usage: "call",
        enclosingSymbol: "UserService.createUser",
      },
    ]);
  });
});
