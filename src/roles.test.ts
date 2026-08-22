import { expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyRolePrompt, listRoles, loadRole, parseRole } from "./roles.ts";

test("frontmatter sets model thinking and prompt", () => {
  const role = parseRole("brief", "---\nmodel: x\nthinking: high\n---\nBe brief.\n");
  expect(role.model).toBe("x");
  expect(role.thinking).toBe("high");
  expect(role.prompt).toBe("Be brief.");
});

test("plain markdown is the prompt", () => {
  expect(parseRole("plain", "You are terse.").prompt).toBe("You are terse.");
});

test("INPUT placeholder becomes the user prompt", () => {
  const applied = applyRolePrompt(
    { name: "wrap", prompt: "Translate: __INPUT__" },
    "hola",
  );
  expect(applied.prompt).toBe("Translate: hola");
  expect(applied.systemPrompt).toBeUndefined();
});

test("list and load roles from config dir", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-roles-"));
  await mkdir(join(dir, "roles"), { recursive: true });
  await writeFile(join(dir, "roles", "b.md"), "B");
  await writeFile(join(dir, "roles", "a.md"), "---\nmodel: m\n---\nA");
  expect(await listRoles(dir)).toEqual(["a", "b"]);
  const loaded = await loadRole("a", dir);
  expect(loaded.model).toBe("m");
  expect(loaded.prompt).toBe("A");
});
