export type StreamState = {
  committed: string[];
  open: string;
  fenceDepth: number;
};

export type StreamTick =
  | { type: "open"; text: string }
  | { type: "line"; text: string; glowable: boolean }
  | { type: "turn"; markdown: string };

export function emptyStream(): StreamState {
  return { committed: [], open: "", fenceDepth: 0 };
}

function fenceDelta(line: string): number {
  const matches = line.match(/^ {0,3}```/gm);
  return matches ? matches.length : 0;
}

export function ingestDelta(state: StreamState, delta: string): { state: StreamState; ticks: StreamTick[] } {
  const next: StreamState = {
    committed: [...state.committed],
    open: state.open + delta,
    fenceDepth: state.fenceDepth,
  };
  const ticks: StreamTick[] = [];
  const parts = next.open.split("\n");
  next.open = parts.pop() ?? "";
  for (const line of parts) {
    next.fenceDepth += fenceDelta(line);
    if (next.fenceDepth < 0) next.fenceDepth = 0;
    const glowable = next.fenceDepth === 0;
    next.committed.push(line);
    ticks.push({ type: "line", text: line, glowable });
  }
  ticks.push({ type: "open", text: next.open });
  return { state: next, ticks };
}

export function finishTurn(state: StreamState): { markdown: string; tick: StreamTick } {
  const lines = [...state.committed];
  if (state.open.length > 0) lines.push(state.open);
  const markdown = lines.join("\n");
  return { markdown, tick: { type: "turn", markdown } };
}
