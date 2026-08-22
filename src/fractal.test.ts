import { expect, test } from "bun:test";
import {
  cardSize,
  fractalLine,
  iterColor,
  juliaEscape,
  juliaSeed,
  renderFractalFrame,
  startFractalWait,
} from "./fractal.ts";
import { stripAnsi } from "./rainbow.ts";

test("origin with c=0 never escapes", () => {
  expect(juliaEscape(0, 0, 0, 0, 20)).toBe(20);
});

test("far point escapes immediately", () => {
  expect(juliaEscape(3, 3, 0, 0, 20)).toBe(0);
});

test("rotating seed moves", () => {
  const a = juliaSeed(0);
  const b = juliaSeed(1);
  expect(a.cx).not.toBe(b.cx);
});

test("frame has requested rows and truecolor cells", () => {
  const frame = renderFractalFrame({ width: 40, rows: 4, time: 0.4, cardWidth: 16 });
  expect(frame.split("\n")).toHaveLength(4);
  expect(frame).toContain("\u001b[38;2;");
  expect(frame.match(/▀/g)?.length).toBe(16 * 4);
});

test("palette stays dark at the interior and warms at the edge", () => {
  const inside = iterColor(96);
  const edge = iterColor(8);
  expect(inside[0] + inside[1] + inside[2]).toBeLessThan(40);
  expect(edge[0]).toBeGreaterThan(inside[0]);
});

test("card is centered in a wider terminal", () => {
  expect(cardSize(80, 52)).toEqual({ width: 52, pad: 14 });
});

test("frames at different times are not identical", () => {
  const a = renderFractalFrame({ width: 24, rows: 3, time: 0 });
  const b = renderFractalFrame({ width: 24, rows: 3, time: 1.2 });
  expect(a).not.toBe(b);
});

test("fractalLine colors by iteration not a flat ramp", () => {
  const painted = fractalLine("abcdef", 0.2);
  expect(stripAnsi(painted)).toBe("abcdef");
  expect(painted.startsWith("\u001b[38;2;")).toBe(true);
});

test("wait handle paints then clears", () => {
  const writes: string[] = [];
  let tick: (() => void) | undefined;
  const handle = startFractalWait((text) => writes.push(text), {
    width: 12,
    rows: 3,
    intervalMs: 10,
    now: () => 1,
    setIntervalFn: ((fn: () => void) => {
      tick = fn;
      return 1 as unknown as ReturnType<typeof setInterval>;
    }) as typeof setInterval,
    clearIntervalFn: (() => {}) as typeof clearInterval,
  });
  expect(handle.frames).toBe(1);
  tick?.();
  expect(handle.frames).toBe(2);
  handle.stop();
  expect(writes.some((chunk) => chunk.includes("▀"))).toBe(true);
  expect(writes[0]).toContain("\u001b[?25l");
  expect(writes[0]).toContain("\u001b[?2026h");
  expect(writes.at(-1)).toContain("\u001b[?25h");
  expect(writes.join("")).not.toContain("\u001b[J");
});
