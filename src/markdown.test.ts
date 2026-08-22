import { expect, test } from "bun:test";
import { extractCode, GlowMarkdown, IdentityMarkdown } from "./markdown.ts";

test("extractCode pulls fenced bodies", () => {
  expect(extractCode("say\n```ts\nconst x = 1\n```\n")).toBe("const x = 1");
});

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

test("glow adapter uses a custom style path", async () => {
  let seen: string[] = [];
  const renderer = new GlowMarkdown("glow", async (cmd) => {
    seen = cmd;
    return "ok";
  }, "/tmp/theme.json");
  await renderer.render("# hi", 80);
  expect(seen).toEqual(["glow", "-s", "/tmp/theme.json", "-w", "80"]);
});

test("setStyle changes the next glow invocation", async () => {
  let seen: string[] = [];
  const renderer = new GlowMarkdown("glow", async (cmd) => {
    seen = cmd;
    return "ok";
  }, "dark");
  renderer.setStyle("light");
  await renderer.render("# hi", 80);
  expect(seen[2]).toBe("light");
});
