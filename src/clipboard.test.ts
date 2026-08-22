import { expect, test } from "bun:test";
import { copyText } from "./clipboard.ts";

test("copyText tries candidates until one exits 0", async () => {
  const seen: string[][] = [];
  const ok = await copyText("hi", async (cmd, input) => {
    seen.push(cmd);
    if (cmd[0] === "pbcopy") {
      expect(input).toBe("hi");
      return 0;
    }
    throw new Error("missing");
  });
  expect(ok).toBe(true);
  expect(seen[0]).toEqual(["wl-copy"]);
  expect(seen.at(-1)).toEqual(["pbcopy"]);
});
