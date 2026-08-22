import { expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "./cli.ts";
import { FakeEngine } from "./engine-fake.ts";
import { IdentityMarkdown } from "./markdown.ts";
import { runChat } from "./run.ts";

test("runChat streams fake engine and snaps identity markdown", async () => {
  const writes: string[] = [];
  const result = await runChat(
    parseArgs(["--no-session", "hi"]),
    new FakeEngine(["pong"]),
    new IdentityMarkdown(),
    { write: (text) => writes.push(text), width: 80 },
  );
  expect(result.text).toBe("pong");
  expect(result.faded).toBe(true);
  expect(writes.join("")).toContain("pong");
  expect(writes.join("")).toContain("[1] retry");
});

test("code mode skips chips", async () => {
  const writes: string[] = [];
  await runChat(
    parseArgs(["-c", "--no-session", "n"]),
    new FakeEngine(["code"]),
    new IdentityMarkdown(),
    { write: (text) => writes.push(text), width: 80 },
  );
  expect(writes.join("")).not.toContain("[1] retry");
});

test("session persist", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  const result = await runChat(
    parseArgs(["-s", "demo", "hi"]),
    new FakeEngine(["pong"]),
    new IdentityMarkdown(),
    { write: () => {}, width: 80 },
    dir,
  );
  expect(result.sessionFile).toContain("demo.jsonl");
});

test("retry chip runs a second turn then quit", async () => {
  const keys = ["1", "q"];
  const result = await runChat(
    parseArgs(["--no-session", "hi"]),
    new FakeEngine(["pong"]),
    new IdentityMarkdown(),
    { write: () => {}, width: 80, readKey: async () => keys.shift() ?? null },
  );
  expect(result.turns).toBe(2);
  expect(result.action).toBe("quit");
});

test("session history is passed into the engine", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  await runChat(
    parseArgs(["-s", "demo", "hi"]),
    new FakeEngine(["pong"]),
    new IdentityMarkdown(),
    { write: () => {}, width: 80 },
    dir,
  );
  let historyLen = -1;
  const engine = new FakeEngine(["ok"]);
  const orig = engine.stream.bind(engine);
  engine.stream = async function* (request) {
    historyLen = request.history.length;
    yield* orig(request);
  };
  await runChat(
    parseArgs(["-s", "demo", "again"]),
    engine,
    new IdentityMarkdown(),
    { write: () => {}, width: 80 },
    dir,
  );
  expect(historyLen).toBe(2);
});

test("file attach is in the prompt path", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  const file = join(dir, "note.md");
  await writeFile(file, "secret-note");
  let seen = "";
  const engine = new FakeEngine(["ok"]);
  const orig = engine.stream.bind(engine);
  engine.stream = async function* (request) {
    seen = request.prompt;
    yield* orig(request);
  };
  await runChat(
    parseArgs(["--no-session", "-f", file, "look"]),
    engine,
    new IdentityMarkdown(),
    { write: () => {}, width: 80 },
  );
  expect(seen).toContain("secret-note");
  expect(seen).toContain("look");
});
