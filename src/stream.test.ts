import { expect, test } from "bun:test";
import { emptyStream, finishTurn, ingestDelta } from "./stream.ts";

test("open line is not glowable until newline", () => {
  const { ticks } = ingestDelta(emptyStream(), "hel");
  expect(ticks).toEqual([{ type: "open", text: "hel" }]);
});

test("newline commits a glowable line", () => {
  const { state, ticks } = ingestDelta(emptyStream(), "hi\n");
  expect(state.committed).toEqual(["hi"]);
  expect(ticks.some((tick) => tick.type === "line" && tick.glowable)).toBe(true);
});

test("fence blocks glowable paragraph commits", () => {
  let stream = emptyStream();
  const first = ingestDelta(stream, "```ts\n");
  stream = first.state;
  const second = ingestDelta(stream, "const x =\n");
  const line = second.ticks.find((tick) => tick.type === "line" && tick.text.startsWith("const"));
  expect(line && line.type === "line" && line.glowable).toBe(false);
});

test("finishTurn joins markdown", () => {
  let stream = emptyStream();
  stream = ingestDelta(stream, "a\nb").state;
  expect(finishTurn(stream).markdown).toBe("a\nb");
});
