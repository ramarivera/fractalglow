import { expect, test } from "bun:test";
import { consumeInput, parseCursorPosition } from "./tty.ts";

test("consume a key", () => {
  expect(consumeInput("1abc")).toEqual({ event: "1", rest: "abc" });
});

test("consume a full SGR mouse sequence", () => {
  const seq = "\u001b[<0;10;5M";
  expect(consumeInput(`${seq}x`)).toEqual({ event: seq, rest: "x" });
});

test("wait for incomplete mouse seq", () => {
  expect(consumeInput("\u001b[<0;10")).toEqual({ event: null, rest: "\u001b[<0;10" });
});

test("parse cursor report", () => {
  expect(parseCursorPosition("\u001b[12;4R")).toEqual({ y: 12, x: 4 });
});
