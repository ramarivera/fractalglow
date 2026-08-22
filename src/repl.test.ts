import { expect, test } from "bun:test";
import { parseArgs } from "./cli.ts";
import { FakeEngine } from "./engine-fake.ts";
import { IdentityMarkdown } from "./markdown.ts";
import {
  applyReplCommand,
  collectMultiline,
  completeRepl,
  initialReplState,
  parseReplLine,
  runRepl,
  wantsRepl,
} from "./repl.ts";

test("bare tty with no prompt wants repl", () => {
  expect(wantsRepl(parseArgs([]), true)).toBe(true);
  expect(wantsRepl(parseArgs(["hi"]), true)).toBe(false);
  expect(wantsRepl(parseArgs([]), false)).toBe(false);
  expect(wantsRepl(parseArgs(["-e"]), true)).toBe(false);
});

test("parse dot commands", () => {
  expect(parseReplLine(".undo")).toEqual({ type: "command", name: ".undo", args: "" });
  expect(parseReplLine(".set model x")).toEqual({ type: "command", name: ".set", args: "model x" });
  expect(parseReplLine("hello")).toEqual({ type: "chat", text: "hello" });
});

test("tab complete set keys", () => {
  expect(completeRepl(".ex")).toEqual([".exit"]);
  expect(completeRepl(".set m")).toEqual([".set model"]);
});

test("multiline wraps inner text", async () => {
  const lines = ["hello", "world", ":::"];
  const joined = await collectMultiline(":::", async () => lines.shift() ?? null);
  expect(joined).toBe("hello\nworld");
});

test("undo drops the last turn", async () => {
  const state = initialReplState(parseArgs([]));
  state.history = [
    { role: "user", text: "a" },
    { role: "assistant", text: "1" },
    { role: "user", text: "b" },
    { role: "assistant", text: "2" },
  ];
  const writes: string[] = [];
  const result = await applyReplCommand(state, ".undo", "", { write: (text) => writes.push(text), width: 80 });
  expect(result.state.history).toEqual([
    { role: "user", text: "a" },
    { role: "assistant", text: "1" },
  ]);
});

test("repl chats then copies and exits", async () => {
  const lines = ["hello", ".copy", ".exit"];
  const copied: string[] = [];
  const writes: string[] = [];
  const state = await runRepl(
    parseArgs(["--no-session"]),
    new FakeEngine(["pong"]),
    new IdentityMarkdown(),
    {
      write: (text) => writes.push(text),
      width: 80,
      readLine: async () => lines.shift() ?? null,
      copy: async (text) => {
        copied.push(text);
        return true;
      },
    },
  );
  expect(state.lastText).toBe("pong");
  expect(copied).toEqual(["pong"]);
  expect(writes.join("")).toContain("copied");
});
