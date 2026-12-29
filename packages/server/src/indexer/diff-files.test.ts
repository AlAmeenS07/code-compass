import { describe, expect, it } from "vitest";
import { diffFiles } from "./diff-files.js";

describe("diffFiles", () => {
  it("finds added, updated, unchanged and deleted files", () => {
    const saved = [
      { path: "a.ts", blobSha: "111" },
      { path: "b.ts", blobSha: "222" },
      { path: "d.ts", blobSha: "444" },
    ];
    const current = [
      { path: "a.ts", blobSha: "111" },
      { path: "b.ts", blobSha: "999" },
      { path: "c.ts", blobSha: "333" },
    ];

    expect(diffFiles(saved, current)).toEqual({
      added: [{ path: "c.ts", blobSha: "333" }],
      updated: [{ path: "b.ts", blobSha: "999" }],
      unchanged: [{ path: "a.ts", blobSha: "111" }],
      deleted: [{ path: "d.ts", blobSha: "444" }],
    });
  });

  it("treats a renamed file as one deleted and one added", () => {
    const diff = diffFiles([{ path: "old.ts", blobSha: "1" }], [{ path: "new.ts", blobSha: "1" }]);

    expect(diff.deleted).toEqual([{ path: "old.ts", blobSha: "1" }]);
    expect(diff.added).toEqual([{ path: "new.ts", blobSha: "1" }]);
  });
});
