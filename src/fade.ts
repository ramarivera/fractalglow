import { fractalLine } from "./fractal.ts";
import { visibleLineCount } from "./rainbow.ts";
import { createSpring, stepSpring } from "./spring.ts";

const SYNC_BEGIN = "\u001b[?2026h";
const SYNC_END = "\u001b[?2026l";

export function shouldFade(plain: string, glow: string): boolean {
  const a = visibleLineCount(plain);
  const b = visibleLineCount(glow);
  return a > 0 && a === b;
}

export function cursorHome(writtenLines: number, atNewline: boolean): number {
  if (writtenLines <= 0) return 0;
  return atNewline ? writtenLines : Math.max(0, writtenLines - 1);
}

export function replaceBlockPacket(content: string, home: number): string {
  const body = content
    .split("\n")
    .map((line) => `${line}\u001b[K`)
    .join("\n");
  const move = home > 0 ? `\u001b[${home}F` : "";
  return `${SYNC_BEGIN}${move}${body}\n${SYNC_END}`;
}

export function fadeFrame(plain: string, glow: string, t: number): string {
  if (t >= 0.9 || !shouldFade(plain, glow)) return glow;
  return plain
    .split("\n")
    .map((line) => fractalLine(line, t * 6))
    .join("\n");
}

export function fadeFrames(plain: string, glow: string, steps = 10): string[] {
  if (!shouldFade(plain, glow)) return [glow];
  const spring = createSpring(14, 0.9);
  let state = { pos: 0, vel: 0 };
  const frames: string[] = [];
  for (let i = 0; i < steps; i++) {
    state = stepSpring(spring, state, 1, 1 / 30);
    frames.push(fadeFrame(plain, glow, state.pos));
  }
  frames.push(glow);
  return frames;
}
