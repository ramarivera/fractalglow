import { expect, test } from "bun:test";
import { applyKey, emptyEditor, historyMatches } from "./editor.ts";
import { completeRepl } from "./repl.ts";

test("tab completes a unique command", () => {
  let state = emptyEditor();
  for (const key of [".", "e", "x"]) {
    state = applyKey(state, key, completeRepl).state;
  }
  const tick = applyKey(state, "\t", completeRepl);
  expect(tick.state.buffer).toBe(".exit");
});

test("enter submits the buffer", () => {
  let state = emptyEditor();
  state = applyKey(state, "h", completeRepl).state;
  state = applyKey(state, "i", completeRepl).state;
  const tick = applyKey(state, "\r", completeRepl);
  expect(tick.submit).toBe("hi");
});

test("history search finds git status", () => {
  let state = emptyEditor(["ls", "git status"]);
  state = applyKey(state, "\u0012", completeRepl).state;
  state = applyKey(state, "g", completeRepl).state;
  state = applyKey(state, "i", completeRepl).state;
  state = applyKey(state, "t", completeRepl).state;
  expect(state.mode).toBe("search");
  expect(state.buffer).toBe("git status");
});

test("historyMatches is newest first", () => {
  expect(historyMatches(["ls", "git status", "git diff"], "git")).toEqual(["git diff", "git status"]);
});
