import { expect, test } from "bun:test";
import { actionFromInput, DEFAULT_CHIPS, hitTest, layoutChips, parseSgrMouse } from "./chips.ts";

test("key and click dispatch the same action", () => {
  const boxes = layoutChips(DEFAULT_CHIPS, 1, 4);
  const byKey = actionFromInput(DEFAULT_CHIPS, boxes, "1");
  const click = `\u001b[<0;${boxes[0].x};${boxes[0].y}M`;
  const byClick = actionFromInput(DEFAULT_CHIPS, boxes, click);
  expect(byKey).toBe("retry");
  expect(byClick).toBe("retry");
});

test("missed click is null", () => {
  const boxes = layoutChips(DEFAULT_CHIPS, 1, 4);
  expect(hitTest(boxes, 200, 4)).toBeNull();
});

test("parse SGR mouse", () => {
  expect(parseSgrMouse("\u001b[<0;10;5M")).toEqual({ button: 0, x: 10, y: 5, press: true });
});
