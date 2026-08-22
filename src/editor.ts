export type EditorMode = "edit" | "search";

export type EditorState = {
  buffer: string;
  cursor: number;
  history: string[];
  historyIndex: number;
  draft: string;
  mode: EditorMode;
  search: string;
  searchAt: number;
};

export type EditorTick = {
  state: EditorState;
  submit?: string;
  eof?: boolean;
  completions?: string[];
};

export function emptyEditor(history: string[] = []): EditorState {
  return {
    buffer: "",
    cursor: 0,
    history,
    historyIndex: history.length,
    draft: "",
    mode: "edit",
    search: "",
    searchAt: 0,
  };
}

export function commonPrefix(items: string[]): string {
  if (items.length === 0) return "";
  let prefix = items[0];
  for (const item of items.slice(1)) {
    let i = 0;
    while (i < prefix.length && i < item.length && prefix[i] === item[i]) i++;
    prefix = prefix.slice(0, i);
  }
  return prefix;
}

export function historyMatches(history: string[], query: string): string[] {
  if (!query) return [...history].reverse();
  const q = query.toLowerCase();
  return [...history].reverse().filter((line) => line.toLowerCase().includes(q));
}

function insert(state: EditorState, text: string): EditorState {
  const buffer = state.buffer.slice(0, state.cursor) + text + state.buffer.slice(state.cursor);
  return { ...state, buffer, cursor: state.cursor + text.length };
}

function setBuffer(state: EditorState, buffer: string, cursor = buffer.length): EditorState {
  return { ...state, buffer, cursor };
}

function applySearch(state: EditorState): EditorState {
  const hits = historyMatches(state.history, state.search);
  const hit = hits[state.searchAt] ?? hits[0] ?? "";
  return setBuffer({ ...state, mode: "search" }, hit);
}

export function applyKey(
  state: EditorState,
  key: string,
  complete: (buffer: string) => string[] = () => [],
): EditorTick {
  if (key === "\u0003") {
    if (state.mode === "search") {
      return { state: { ...emptyEditor(state.history), draft: state.draft } };
    }
    return { state: setBuffer({ ...state, historyIndex: state.history.length, draft: "" }, "") };
  }
  if (key === "\u0004") {
    if (state.buffer.length === 0) return { state, eof: true };
    const cursor = Math.min(state.cursor, state.buffer.length - 1);
    const buffer = state.buffer.slice(0, cursor) + state.buffer.slice(cursor + 1);
    return { state: { ...state, buffer, cursor } };
  }
  if (key === "\u0007" || key === "\u001b") {
    if (state.mode === "search") {
      return { state: setBuffer({ ...state, mode: "edit", search: "", searchAt: 0 }, state.draft) };
    }
    return { state };
  }
  if (key === "\r" || key === "\n") {
    return { state: emptyEditor(state.history), submit: state.buffer };
  }
  if (key === "\u0012") {
    if (state.mode === "search") {
      const hits = historyMatches(state.history, state.search);
      const searchAt = hits.length === 0 ? 0 : (state.searchAt + 1) % hits.length;
      return { state: applySearch({ ...state, searchAt }) };
    }
    return { state: applySearch({ ...state, mode: "search", search: "", searchAt: 0, draft: state.buffer }) };
  }

  if (state.mode === "search") {
    if (key === "\u007f" || key === "\b") {
      const search = state.search.slice(0, -1);
      return { state: applySearch({ ...state, search, searchAt: 0 }) };
    }
    if (key.length === 1 && key >= " ") {
      return { state: applySearch({ ...state, search: state.search + key, searchAt: 0 }) };
    }
    return { state };
  }

  if (key === "\t") {
    const items = complete(state.buffer);
    if (items.length === 0) return { state };
    if (items.length === 1) return { state: setBuffer(state, items[0]), completions: items };
    const prefix = commonPrefix(items);
    const next = prefix.length > state.buffer.length ? prefix : state.buffer;
    return { state: setBuffer(state, next), completions: items };
  }
  if (key === "\u007f" || key === "\b") {
    if (state.cursor === 0) return { state };
    const buffer = state.buffer.slice(0, state.cursor - 1) + state.buffer.slice(state.cursor);
    return { state: { ...state, buffer, cursor: state.cursor - 1 } };
  }
  if (key === "\u0001" || key === "\u001b[H") {
    return { state: { ...state, cursor: 0 } };
  }
  if (key === "\u0005" || key === "\u001b[F") {
    return { state: { ...state, cursor: state.buffer.length } };
  }
  if (key === "\u0015") {
    return { state: setBuffer(state, "") };
  }
  if (key === "\u0017") {
    const head = state.buffer.slice(0, state.cursor).replace(/\s+$/, "").replace(/\S+$/, "");
    const buffer = head + state.buffer.slice(state.cursor);
    return { state: { ...state, buffer, cursor: head.length } };
  }
  if (key === "\u001b[A") {
    if (state.history.length === 0 || state.historyIndex === 0) return { state };
    const draft = state.historyIndex === state.history.length ? state.buffer : state.draft;
    const historyIndex = state.historyIndex - 1;
    return { state: setBuffer({ ...state, draft, historyIndex }, state.history[historyIndex]) };
  }
  if (key === "\u001b[B") {
    if (state.historyIndex >= state.history.length) return { state };
    const historyIndex = state.historyIndex + 1;
    const buffer = historyIndex === state.history.length ? state.draft : state.history[historyIndex];
    return { state: setBuffer({ ...state, historyIndex }, buffer) };
  }
  if (key === "\u001b[C") {
    return { state: { ...state, cursor: Math.min(state.buffer.length, state.cursor + 1) } };
  }
  if (key === "\u001b[D") {
    return { state: { ...state, cursor: Math.max(0, state.cursor - 1) } };
  }
  if (key === "\u001b[3~") {
    if (state.cursor >= state.buffer.length) return { state };
    const buffer = state.buffer.slice(0, state.cursor) + state.buffer.slice(state.cursor + 1);
    return { state: { ...state, buffer } };
  }
  if (key.length === 1 && key >= " ") {
    return { state: insert(state, key) };
  }
  return { state };
}

export function promptPrefix(state: EditorState, prompt = "> "): string {
  if (state.mode === "search") return `(reverse-i-search)'${state.search}': `;
  return prompt;
}

export function renderEditor(state: EditorState, prompt = "> "): string {
  const prefix = promptPrefix(state, prompt);
  return `\r${prefix}${state.buffer}\u001b[K\r\u001b[${prefix.length + state.cursor + 1}G`;
}

export async function readLineTty(
  readKey: () => Promise<string | null>,
  write: (text: string) => void,
  history: string[],
  complete: (buffer: string) => string[],
  prompt = "> ",
): Promise<string | null> {
  let state = emptyEditor(history);
  write(renderEditor(state, prompt));
  while (true) {
    const key = await readKey();
    if (key === null) {
      write("\n");
      return null;
    }
    const tick = applyKey(state, key, complete);
    state = tick.state;
    if (tick.completions && tick.completions.length > 1) {
      write(`\n${tick.completions.join("  ")}\n`);
    }
    write(renderEditor(state, prompt));
    if (tick.eof) {
      write("\n");
      return null;
    }
    if (tick.submit !== undefined) {
      write("\n");
      return tick.submit;
    }
  }
}
