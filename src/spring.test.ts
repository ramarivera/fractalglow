import { expect, test } from "bun:test";
import { createSpring, settle, stepSpring } from "./spring.ts";

test("spring moves toward the target", () => {
  const spring = createSpring(16, 0.9);
  let state = { pos: 0, vel: 0 };
  state = stepSpring(spring, state, 1, 1 / 30);
  expect(state.pos).toBeGreaterThan(0);
  expect(state.pos).toBeLessThan(1);
});

test("spring settles", () => {
  const steps = settle(createSpring(), 0, 1);
  expect(steps).toBeLessThan(240);
  expect(steps).toBeGreaterThan(5);
});
