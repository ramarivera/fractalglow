export const ENABLE_MOUSE = "\u001b[?1006h\u001b[?1000h";
export const DISABLE_MOUSE = "\u001b[?1000l\u001b[?1006l";

/** Pull one key or a complete SGR mouse sequence from a raw buffer. */
export function consumeInput(buffer: string): { event: string | null; rest: string } {
  if (buffer.length === 0) return { event: null, rest: "" };
  if (buffer.startsWith("\u001b[<")) {
    const done = buffer.search(/[Mm]/);
    if (done === -1) return { event: null, rest: buffer };
    return { event: buffer.slice(0, done + 1), rest: buffer.slice(done + 1) };
  }
  if (buffer.startsWith("\u001b[")) {
    const done = buffer.search(/[A-Za-z]/);
    if (done === -1) return { event: null, rest: buffer };
    return { event: buffer.slice(0, done + 1), rest: buffer.slice(done + 1) };
  }
  if (buffer.startsWith("\u001b") && buffer.length < 2) {
    return { event: null, rest: buffer };
  }
  return { event: buffer[0], rest: buffer.slice(1) };
}

export function parseCursorPosition(seq: string): { x: number; y: number } | null {
  const match = seq.match(/\u001b\[(\d+);(\d+)R/);
  if (!match) return null;
  return { y: Number(match[1]), x: Number(match[2]) };
}

export function queryCursorPosition(
  input: NodeJS.ReadStream,
  output: NodeJS.WriteStream,
): Promise<{ x: number; y: number } | null> {
  if (!input.isTTY || !output.isTTY) return Promise.resolve(null);
  return new Promise((resolve) => {
    let buffer = "";
    const finish = (value: { x: number; y: number } | null) => {
      clearTimeout(timer);
      input.off("data", onData);
      resolve(value);
    };
    const onData = (chunk: Buffer | string) => {
      buffer += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
      const pos = parseCursorPosition(buffer);
      if (pos) finish(pos);
    };
    const timer = setTimeout(() => finish(null), 150);
    input.once("data", onData);
    output.write("\u001b[6n");
  });
}

export async function readRawEvent(input: NodeJS.ReadStream): Promise<string | null> {
  if (!input.isTTY) return null;
  input.setRawMode?.(true);
  input.resume();
  try {
    let buffer = "";
    for await (const chunk of input) {
      buffer += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
      const taken = consumeInput(buffer);
      if (taken.event) return taken.event;
      buffer = taken.rest;
    }
    return null;
  } finally {
    input.setRawMode?.(false);
  }
}

export async function readTerminalEvent(
  input: NodeJS.ReadStream,
  output: NodeJS.WriteStream,
): Promise<string | null> {
  if (!input.isTTY || !output.isTTY) return null;
  output.write(ENABLE_MOUSE);
  try {
    const event = await readRawEvent(input);
    if (event === "\u0003") return null;
    return event;
  } finally {
    output.write(DISABLE_MOUSE);
  }
}
