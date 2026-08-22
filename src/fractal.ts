import { truecolor } from "./rainbow.ts";

const MAX_ITER = 96;
const HIDE_CURSOR = "\u001b[?25l";
const SHOW_CURSOR = "\u001b[?25h";
const SYNC_BEGIN = "\u001b[?2026h";
const SYNC_END = "\u001b[?2026l";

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
  if (i === 0) return 0;
  if (i === maxIter) return maxIter;
  const logZn = Math.log(Math.max(x * x + y * y, 1e-12)) / 2;
  const nu = Math.log(Math.max(logZn / Math.log(2), 1e-12)) / Math.log(2);
  return Math.max(0, i + 1 - nu);
}

export function juliaSeed(time: number): { cx: number; cy: number } {
  const angle = time * 0.11;
  const radius = 0.745;
  return { cx: radius * Math.cos(angle), cy: radius * Math.sin(angle) };
}

type Rgb = [number, number, number];

/** Quiet magma/twilight stops. No rainbow cycling. */
const STOPS: { t: number; rgb: Rgb }[] = [
  { t: 0, rgb: [7, 5, 14] },
  { t: 0.16, rgb: [36, 17, 62] },
  { t: 0.32, rgb: [88, 28, 92] },
  { t: 0.48, rgb: [168, 48, 78] },
  { t: 0.64, rgb: [220, 110, 62] },
  { t: 0.8, rgb: [236, 188, 122] },
  { t: 1, rgb: [248, 236, 214] },
];

const INTERIOR: Rgb = [6, 4, 12];

export function lerpRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const c = Math.min(1, Math.max(0, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * c),
    Math.round(a[1] + (b[1] - a[1]) * c),
    Math.round(a[2] + (b[2] - a[2]) * c),
  ];
}

export function iterColor(iter: number, maxIter = MAX_ITER): Rgb {
  if (iter >= maxIter - 0.5) return INTERIOR;
  const t = Math.log1p(iter) / Math.log1p(maxIter);
  for (let i = 1; i < STOPS.length; i++) {
    const prev = STOPS[i - 1];
    const next = STOPS[i];
    if (t <= next.t) {
      const local = (t - prev.t) / (next.t - prev.t);
      return lerpRgb(prev.rgb, next.rgb, local);
    }
  }
  return STOPS[STOPS.length - 1].rgb;
}

function sample(
  px: number,
  py: number,
  width: number,
  height: number,
  time: number,
): Rgb {
  const { cx, cy } = juliaSeed(time);
  const zx = ((px + 0.5) / width) * 2.8 - 1.4;
  const zy = ((py + 0.5) / height) * 1.7 - 0.85;
  return iterColor(juliaSmooth(zx, zy, cx, cy));
}

/** One cell: ▀ with fg=upper pixel, bg=lower pixel. */
export function halfBlock(upper: Rgb, lower: Rgb): string {
  return `\u001b[38;2;${upper[0]};${upper[1]};${upper[2]};48;2;${lower[0]};${lower[1]};${lower[2]}m▀\u001b[0m`;
}

export type FractalFrameOpts = {
  width: number;
  rows: number;
  time: number;
  cardWidth?: number;
};

export function cardSize(termWidth: number, preferred = 52): { width: number; pad: number } {
  const width = Math.max(8, Math.min(preferred, Math.max(8, termWidth)));
  const pad = Math.max(0, Math.floor((termWidth - width) / 2));
  return { width, pad };
}

export function renderFractalFrame(opts: FractalFrameOpts): string {
  const { width, pad } = cardSize(opts.width, opts.cardWidth ?? 52);
  const rows = Math.max(2, opts.rows);
  const pixelHeight = rows * 2;
  const gutter = " ".repeat(pad);
  const lines: string[] = [];
  for (let row = 0; row < rows; row++) {
    let line = gutter;
    const yTop = row * 2;
    const yBot = row * 2 + 1;
    for (let x = 0; x < width; x++) {
      const upper = sample(x, yTop, width, pixelHeight, opts.time);
      const lower = sample(x, yBot, width, pixelHeight, opts.time);
      line += halfBlock(upper, lower);
    }
    lines.push(line);
  }
  return lines.join("\n");
}

/** Stream coloring: Julia iteration at column x and time t. */
export function fractalLine(text: string, time = 0): string {
  const { cx, cy } = juliaSeed(time);
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const zx = (i / Math.max(8, text.length)) * 2.8 - 1.4;
    const [r, g, b] = iterColor(juliaSmooth(zx, 0.08, cx, cy));
    out += truecolor(r, g, b, text[i]);
  }
  return out;
}

function paintPacket(frame: string, rows: number, first: boolean): string {
  const body = frame
    .split("\n")
    .map((line) => `${line}\u001b[K`)
    .join("\n");
  const home = first ? "" : `\u001b[${rows}F`;
  const prefix = first ? HIDE_CURSOR : "";
  return `${prefix}${SYNC_BEGIN}${home}${body}\n${SYNC_END}`;
}

function clearPacket(rows: number): string {
  const blanks = Array.from({ length: rows }, () => "\u001b[2K").join("\n");
  return `${SYNC_BEGIN}\u001b[${rows}F${blanks}\u001b[${rows}F${SYNC_END}${SHOW_CURSOR}`;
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
  const rows = opts.rows ?? 12;
  const intervalMs = opts.intervalMs ?? 40;
  const now = opts.now ?? (() => Date.now() / 1000);
  const setInt = opts.setIntervalFn ?? setInterval;
  const clearInt = opts.clearIntervalFn ?? clearInterval;
  const t0 = now();
  let frames = 0;

  const paint = () => {
    const frame = renderFractalFrame({ width: opts.width, rows, time: now() - t0 });
    write(paintPacket(frame, rows, frames === 0));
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
      if (frames > 0) write(clearPacket(rows));
    },
  };
}
