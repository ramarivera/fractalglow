import { expect, test } from "bun:test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { appendTurn, dropLastTurn, formatHistoryPrompt, listSessions, loadSession, sessionName } from "./sessions.ts";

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
  const loaded = await loadSession("demo", dir);
  expect(loaded).toHaveLength(2);
  expect(loaded[0].role).toBe("user");
});

test("history prompt prepends prior turns", () => {
  expect(
    formatHistoryPrompt(
      [
        { role: "user", text: "hi" },
        { role: "assistant", text: "pong" },
      ],
      "again",
    ),
  ).toBe("User: hi\n\nAssistant: pong\n\nUser: again");
});

test("unnamed session becomes default", () => {
  expect(sessionName(true, false)).toBe("default");
  expect(sessionName("demo", false)).toBe("demo");
  expect(sessionName("demo", true)).toBeUndefined();
});

test("dropLastTurn rewrites the jsonl", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  await appendTurn("demo", "a", "1", dir);
  await appendTurn("demo", "b", "2", dir);
  const left = await dropLastTurn("demo", dir);
  expect(left.map((row) => row.text)).toEqual(["a", "1"]);
});
