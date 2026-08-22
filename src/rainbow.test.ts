import { expect, test } from "bun:test";
import { hueForColumn, rainbowLine, stripAnsi, visibleLineCount } from "./rainbow.ts";

test("rainbow wraps each character in truecolor", () => {
  const painted = rainbowLine("hi");
  expect(painted.startsWith("\u001b[38;2;")).toBe(true);
  expect(stripAnsi(painted)).toBe("hi");
  expect(painted).not.toBe("hi");
});

test("column hues cycle", () => {
  expect(hueForColumn(0)).toBe(0);
  expect(hueForColumn(20)).toBe(0);
});

test("line count", () => {
  expect(visibleLineCount("")).toBe(0);
  expect(visibleLineCount("a\nb")).toBe(2);
});
