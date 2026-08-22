/** Harmonica-style spring. Frequency is angular (rad/s), damping is ratio. */

export type Spring = {
  frequency: number;
  damping: number;
};

export type SpringState = {
  pos: number;
  vel: number;
};

export function createSpring(frequency = 12, damping = 0.9): Spring {
  return { frequency, damping };
}

export function stepSpring(
  spring: Spring,
  state: SpringState,
  target: number,
  dt: number,
): SpringState {
  const omega = spring.frequency;
  const zeta = spring.damping;
  const displacement = state.pos - target;
  const accel = -omega * omega * displacement - 2 * zeta * omega * state.vel;
  const vel = state.vel + accel * dt;
  const pos = state.pos + vel * dt;
  return { pos, vel };
}

export function settle(spring: Spring, from = 0, target = 1, dt = 1 / 60, maxSteps = 240): number {
  let state: SpringState = { pos: from, vel: 0 };
  for (let i = 0; i < maxSteps; i++) {
    state = stepSpring(spring, state, target, dt);
    if (Math.abs(state.pos - target) < 0.002 && Math.abs(state.vel) < 0.002) {
      return i;
    }
  }
  return maxSteps;
}
