import { expect, test } from "bun:test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { appendTurn, listSessions } from "./sessions.ts";

test("empty dir lists nothing", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  expect(await listSessions(dir)).toEqual([]);
});

test("appendTurn writes user and assistant records", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  const file = await appendTurn("demo", "hi", "pong", dir);
  const text = await Bun.file(file).text();
  expect(text).toContain('"role":"user"');
  expect(text).toContain('"role":"assistant"');
  expect(await listSessions(dir)).toEqual(["demo"]);
});
