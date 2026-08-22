import { expect, test } from "bun:test";
import { DEFAULT_MODEL, joinPrompt, parseArgs, ParseError } from "./cli.ts";

test("one-shot prompt defaults to luna/o", () => {
  const parsed = parseArgs(["hello"]);
  expect(parsed.messages).toEqual(["hello"]);
  expect(parsed.model).toBe(DEFAULT_MODEL);
  expect(parsed.thinking).toBe("low");
});

test("unknown flag fails", () => {
  expect(() => parseArgs(["--only-tools"])).toThrow(ParseError);
});

test("code flag", () => {
  expect(parseArgs(["-c", "n"]).code).toBe(true);
});

test("repeatable files", () => {
  expect(parseArgs(["-f", "a.ts", "-f", "b.ts"]).files).toEqual(["a.ts", "b.ts"]);
});

test("join stdin", () => {
  expect(joinPrompt([], "explain this")).toBe("explain this");
  expect(joinPrompt(["hi"], "there")).toBe("hi there");
});

test("demo fractal flag", () => {
  expect(parseArgs(["--demo-fractal"]).demoFractal).toBe(true);
});

test("session flag without name", () => {
  expect(parseArgs(["-s", "--no-stream", "hi"]).session).toBe(true);
});
