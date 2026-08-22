import { expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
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

test("execute confirm runs the extracted command", async () => {
  const ran: string[] = [];
  const result = await runChat(
    parseArgs(["-e", "--no-session", "list"]),
    new FakeEngine(["```sh\nls -la\n```"]),
    new IdentityMarkdown(),
    {
      write: () => {},
      width: 80,
      readKey: async () => "y",
      runCommand: async (command) => {
        ran.push(command);
        return { code: 0, stdout: "ok\n", stderr: "" };
      },
    },
  );
  expect(result.command).toBe("ls -la");
  expect(result.executed).toBe(true);
  expect(ran).toEqual(["ls -la"]);
});

test("execute dry-run does not spawn", async () => {
  let spawned = false;
  const result = await runChat(
    parseArgs(["-e", "--dry-run", "--no-session", "list"]),
    new FakeEngine(["pwd"]),
    new IdentityMarkdown(),
    {
      write: () => {},
      width: 80,
      runCommand: async () => {
        spawned = true;
        return { code: 0, stdout: "", stderr: "" };
      },
    },
  );
  expect(result.command).toBe("pwd");
  expect(result.executed).toBe(false);
  expect(spawned).toBe(false);
});

test("execute skip does not spawn", async () => {
  let spawned = false;
  const result = await runChat(
    parseArgs(["-e", "--no-session", "list"]),
    new FakeEngine(["pwd"]),
    new IdentityMarkdown(),
    {
      write: () => {},
      width: 80,
      readKey: async () => "n",
      runCommand: async () => {
        spawned = true;
        return { code: 0, stdout: "", stderr: "" };
      },
    },
  );
  expect(result.action).toBe("skip");
  expect(result.executed).toBe(false);
  expect(spawned).toBe(false);
});

test("execute without a TTY does not spawn or paint chips", async () => {
  const writes: string[] = [];
  let spawned = false;
  const result = await runChat(
    parseArgs(["-e", "--no-session", "list"]),
    new FakeEngine(["pwd"]),
    new IdentityMarkdown(),
    {
      write: (text) => writes.push(text),
      width: 80,
      runCommand: async () => {
        spawned = true;
        return { code: 0, stdout: "", stderr: "" };
      },
    },
  );
  expect(result.command).toBe("pwd");
  expect(result.executed).toBe(false);
  expect(spawned).toBe(false);
  expect(writes.join("")).toContain("$ pwd");
  expect(writes.join("")).not.toContain("[y] run");
});

test("execute revise regenerates with the typed correction", async () => {
  const keys = ["r"];
  const engine = new FakeEngine([["ls"], ["ls -la"]]);
  const result = await runChat(
    parseArgs(["-e", "--no-session", "list"]),
    engine,
    new IdentityMarkdown(),
    {
      write: () => {},
      width: 80,
      readKey: async () => keys.shift() ?? null,
      readLine: async () => "all files",
    },
  );
  expect(result.turns).toBe(2);
  expect(result.command).toBe("ls -la");
  expect(result.executed).toBe(false);
  expect(engine.lastPrompt).toContain("list");
  expect(engine.lastPrompt).toContain("all files");
});

test("role frontmatter applies model and system prompt", async () => {
  const dir = await mkdtemp(join(tmpdir(), "fractalglow-"));
  const roles = join(dir, "roles");
  await mkdir(roles, { recursive: true });
  await writeFile(join(roles, "brief.md"), "---\nmodel: x\nthinking: high\n---\nBe brief.\n");
  const engine = new FakeEngine(["ok"]);
  await runChat(
    parseArgs(["-r", "brief", "--no-session", "hello"]),
    engine,
    new IdentityMarkdown(),
    { write: () => {}, width: 80 },
    undefined,
    { configDir: dir },
  );
  expect(engine.lastRequest?.model).toBe("x");
  expect(engine.lastRequest?.thinking).toBe("high");
  expect(engine.lastRequest?.systemPrompt).toContain("Be brief.");
});

test("execute plus code does not spawn", async () => {
  let spawned = false;
  await runChat(
    parseArgs(["-e", "-c", "--no-session", "list"]),
    new FakeEngine(["pwd"]),
    new IdentityMarkdown(),
    {
      write: () => {},
      width: 80,
      readKey: async () => "y",
      runCommand: async () => {
        spawned = true;
        return { code: 0, stdout: "", stderr: "" };
      },
    },
  );
  expect(spawned).toBe(false);
});

test("execute turn sends the shell-assistant system prompt", async () => {
  let seen: string | undefined;
  const engine = new FakeEngine(["pwd"]);
  const orig = engine.stream.bind(engine);
  engine.stream = async function* (request) {
    seen = request.systemPrompt;
    yield* orig(request);
  };
  await runChat(
    parseArgs(["-e", "--no-session", "list"]),
    engine,
    new IdentityMarkdown(),
    { write: () => {}, width: 80 },
  );
  expect(seen).toContain("You are a shell assistant.");
  expect(seen).toContain("Output only the command");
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
