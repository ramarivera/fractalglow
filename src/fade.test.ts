import { expect, test } from "bun:test";
import { cursorHome, fadeFrame, shouldFade } from "./fade.ts";

test("matching line counts can fade", () => {
  expect(shouldFade("pong", "pong")).toBe(true);
  expect(shouldFade("a\nb", "a\nb\nc")).toBe(false);
});

test("late fade frames snap to glow", () => {
  expect(fadeFrame("hi", "HI", 1)).toBe("HI");
});

test("cursor home from an in-line last row", () => {
  expect(cursorHome(1, false)).toBe(0);
  expect(cursorHome(3, true)).toBe(3);
  expect(cursorHome(3, false)).toBe(2);
});
