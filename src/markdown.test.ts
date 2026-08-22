import { expect, test } from "bun:test";
import { GlowMarkdown, IdentityMarkdown } from "./markdown.ts";

test("identity renderer returns source", async () => {
  expect(await new IdentityMarkdown().render("# hi", 80)).toBe("# hi");
});

test("glow adapter shells with width and style", async () => {
  let seen: string[] = [];
  const renderer = new GlowMarkdown("glow", async (cmd, input) => {
    seen = cmd;
    return `rendered:${input}`;
  });
  const out = await renderer.render("# hi", 80);
  expect(seen).toEqual(["glow", "-s", "dark", "-w", "80"]);
  expect(out).toBe("rendered:# hi");
});
