import { expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundledStylePath } from "./paths.ts";
import { resolveStyle } from "./style.ts";

test("built-in names pass through", async () => {
  expect(await resolveStyle("dark")).toBe("dark");
  expect(await resolveStyle("dracula")).toBe("dracula");
});

test("bundled fractalglow resolves to a json file", async () => {
  const resolved = await resolveStyle("fractalglow");
  expect(resolved).toBe(bundledStylePath("fractalglow"));
  expect(resolved.endsWith("styles/fractalglow.json")).toBe(true);
});

test("config dir json wins over bundled name", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-style-"));
  await mkdir(join(dir, "styles"), { recursive: true });
  const custom = join(dir, "styles", "fractalglow.json");
  await writeFile(custom, "{}");
  expect(await resolveStyle("fractalglow", dir)).toBe(custom);
});

test("existing path is used as-is", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-style-"));
  const file = join(dir, "mine.json");
  await writeFile(file, "{}");
  expect(await resolveStyle(file)).toBe(file);
});
