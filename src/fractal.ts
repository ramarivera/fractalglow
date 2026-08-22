import { hslToRgb, truecolor } from "./rainbow.ts";
import { createSpring, stepSpring } from "./spring.ts";

const MAX_ITER = 48;

export function juliaEscape(zx: number, zy: number, cx: number, cy: number, maxIter = MAX_ITER): number {
  let i = 0;
  let x = zx;
  let y = zy;
  while (x * x + y * y <= 4 && i < maxIter) {
    const nx = x * x - y * y + cx;
    y = 2 * x * y + cy;
    x = nx;
    i++;
  }
  return i;
}

/** Smooth iteration for coloring. Escaped points are fractional; interior is maxIter. */
export function juliaSmooth(zx: number, zy: number, cx: number, cy: number, maxIter = MAX_ITER): number {
  let i = 0;
  let x = zx;
  let y = zy;
  while (x * x + y * y <= 4 && i < maxIter) {
    const nx = x * x - y * y + cx;
    y = 2 * x * y + cy;
    x = nx;
    i++;
  }
  if (i === maxIter) return maxIter;
  const logZn = Math.log(x * x + y * y) / 2;
  const nu = Math.log(logZn / Math.log(2)) / Math.log(2);
  return i + 1 - nu;
}

export function juliaSeed(time: number): { cx: number; cy: number } {
  const angle = time * 0.35;
  const radius = 0.7885;
  return { cx: radius * Math.cos(angle), cy: radius * Math.sin(angle) };
}

export function iterHue(iter: number, maxIter = MAX_ITER): [number, number, number] {
  if (iter >= maxIter) return [8, 4, 18];
  return hslToRgb((iter * 17) % 360, 92, 58);
}

function sample(px: number, py: number, width: number, height: number, time: number, zoom: number): [number, number, number] {
  const { cx, cy } = juliaSeed(time);
  const zx = ((px / Math.max(1, width - 1)) * 2 - 1) * 1.6 / zoom;
  const zy = ((py / Math.max(1, height - 1)) * 2 - 1) * 1.0 / zoom;
  return iterHue(juliaSmooth(zx, zy, cx, cy));
}

/** One cell: ▀ with fg=upper pixel, bg=lower pixel. */
export function halfBlock(upper: [number, number, number], lower: [number, number, number]): string {
  return `\u001b[38;2;${upper[0]};${upper[1]};${upper[2]};48;2;${lower[0]};${lower[1]};${lower[2]}m▀\u001b[0m`;
}

export type FractalFrameOpts = {
  width: number;
  rows: number;
  time: number;
  zoom?: number;
};

export function renderFractalFrame(opts: FractalFrameOpts): string {
  const width = Math.max(8, Math.min(opts.width, 96));
  const rows = Math.max(2, opts.rows);
  const zoom = opts.zoom ?? 1;
  const pixelHeight = rows * 2;
  const lines: string[] = [];
  for (let row = 0; row < rows; row++) {
    let line = "";
    const yTop = row * 2;
    const yBot = row * 2 + 1;
    for (let x = 0; x < width; x++) {
      const upper = sample(x, yTop, width, pixelHeight, opts.time, zoom);
      const lower = sample(x, yBot, width, pixelHeight, opts.time, zoom);
      line += halfBlock(upper, lower);
    }
    lines.push(line);
  }
  return lines.join("\n");
}

/** Stream coloring: Julia iteration at column x and time t, instead of a flat hue ramp. */
export function fractalLine(text: string, time = 0): string {
  const { cx, cy } = juliaSeed(time);
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const zx = (i / Math.max(8, text.length)) * 3.2 - 1.6;
    const [r, g, b] = iterHue(juliaSmooth(zx, 0.15 * Math.sin(time), cx, cy));
    out += truecolor(r, g, b, text[i]);
  }
  return out;
}

export type WaitHandle = {
  stop: () => void;
  frames: number;
};

export function startFractalWait(
  write: (text: string) => void,
  opts: {
    width: number;
    rows?: number;
    intervalMs?: number;
    now?: () => number;
    setIntervalFn?: typeof setInterval;
    clearIntervalFn?: typeof clearInterval;
  },
): WaitHandle {
  const rows = opts.rows ?? 6;
  const intervalMs = opts.intervalMs ?? 50;
  const now = opts.now ?? (() => Date.now() / 1000);
  const setInt = opts.setIntervalFn ?? setInterval;
  const clearInt = opts.clearIntervalFn ?? clearInterval;
  const t0 = now();
  let frames = 0;
  let zoomState = { pos: 0.72, vel: 0 };
  const spring = createSpring(10, 0.85);

  const paint = () => {
    const t = now() - t0;
    zoomState = stepSpring(spring, zoomState, 1.05, intervalMs / 1000);
    const frame = renderFractalFrame({ width: opts.width, rows, time: t, zoom: zoomState.pos });
    if (frames > 0) write(`\u001b[${rows}A\r\u001b[J`);
    write(`${frame}\n`);
    frames++;
  };

  paint();
  const id = setInt(paint, intervalMs);
  let stopped = false;
  return {
    get frames() {
      return frames;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      clearInt(id);
      if (frames > 0) write(`\u001b[${rows}A\r\u001b[J`);
    },
  };
}
