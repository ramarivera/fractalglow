import { readFile } from "node:fs/promises";
import type { ChatEngine, ChatTurn } from "./engine.ts";
import type { ParsedArgs } from "./cli.ts";
import { joinPrompt } from "./cli.ts";
import { emptyStream, ingestDelta } from "./stream.ts";
import { visibleLineCount } from "./rainbow.ts";
import { fractalLine, startFractalWait } from "./fractal.ts";
import type { MarkdownRenderer } from "./markdown.ts";
import { extractCode } from "./markdown.ts";
import { DEFAULT_CHIPS, actionFromInput, layoutChips, renderChipRow } from "./chips.ts";
import { appendTurn, loadSession, sessionName } from "./sessions.ts";
import { cursorHome, fadeFrames, replaceBlockPacket, shouldFade } from "./fade.ts";

export type Io = {
  write: (text: string) => void;
  width: number;
  stdinText?: string;
  readKey?: () => Promise<string | null>;
  queryCursor?: () => Promise<{ x: number; y: number } | null>;
  animate?: boolean;
};

export type RunResult = {
  text: string;
  paintedLines: number;
  glowLines: number;
  faded: boolean;
  action?: string;
  sessionFile?: string;
  turns: number;
};

export async function loadFiles(paths: string[]): Promise<string> {
  const bodies: string[] = [];
  for (const path of paths) {
    bodies.push(`<file path="${path}">\n${await readFile(path, "utf8")}\n</file>`);
  }
  return bodies.join("\n");
}

export function nextPrompt(action: string, original: string): string | null {
  if (action === "quit") return null;
  if (action === "retry") return original;
  if (action === "shorter") return "Make that shorter.";
  return null;
}

async function streamOnce(
  engine: ChatEngine,
  request: Parameters<ChatEngine["stream"]>[0],
  io: Io,
  noStream: boolean,
): Promise<{ assembled: string; writtenLines: number; atNewline: boolean }> {
  let stream = emptyStream();
  let assembled = "";
  let writtenLines = 0;
  let atNewline = true;
  const wait = io.animate ? startFractalWait(io.write, { width: io.width }) : null;
  let firstToken = true;
  try {
    for await (const event of engine.stream(request)) {
      if (event.type === "error") throw new Error(event.message);
      if (event.type !== "text_delta") continue;
      if (firstToken) {
        wait?.stop();
        firstToken = false;
      }
      assembled += event.text;
      if (noStream) continue;
      const tick = ingestDelta(stream, event.text);
      stream = tick.state;
      for (const item of tick.ticks) {
        if (item.type === "line") {
          io.write(`${fractalLine(item.text, assembled.length / 24)}\n`);
          writtenLines++;
          atNewline = true;
        } else if (item.type === "open" && item.text.length > 0) {
          io.write(`\r${fractalLine(item.text, assembled.length / 24)}\u001b[K`);
          if (atNewline) writtenLines++;
          atNewline = false;
        }
      }
    }
  } finally {
    wait?.stop();
  }
  return { assembled, writtenLines, atNewline };
}

async function settleTurn(
  assembled: string,
  writtenLines: number,
  atNewline: boolean,
  markdown: MarkdownRenderer,
  io: Io,
  codeOnly: boolean,
): Promise<{ faded: boolean; glowLines: number; painted: number; display: string }> {
  const glowRaw = await markdown.render(assembled, io.width);
  const display = codeOnly ? extractCode(assembled) : glowRaw;
  const glowLines = visibleLineCount(display);
  const faded = writtenLines > 0 && shouldFade(assembled, display);
  const home = cursorHome(writtenLines, atNewline);
  if (writtenLines === 0 || codeOnly) {
    io.write(`\n${display}\n`);
  } else if (faded) {
    for (const frame of fadeFrames(assembled, display)) {
      io.write(replaceBlockPacket(frame, home));
    }
  } else {
    io.write(replaceBlockPacket(display, home));
  }
  return { faded, glowLines, painted: writtenLines, display };
}

export async function runChat(
  args: ParsedArgs,
  engine: ChatEngine,
  markdown: MarkdownRenderer,
  io: Io,
  dataDir?: string,
): Promise<RunResult> {
  const attached = args.files.length > 0 ? await loadFiles(args.files) : "";
  const original = [joinPrompt(args.messages, io.stdinText), attached].filter(Boolean).join("\n\n");
  if (!original) throw new Error("prompt required");

  const name = sessionName(args.session, args.noSession);
  const history: ChatTurn[] = name ? await loadSession(name, dataDir) : [];

  let prompt = original;
  let lastText = "";
  let lastPainted = 0;
  let lastGlowLines = 0;
  let faded = false;
  let action: string | undefined;
  let sessionFile: string | undefined;
  let turns = 0;

  while (prompt) {
    const streamed = await streamOnce(
      engine,
      {
        prompt,
        systemPrompt: args.systemPrompt,
        model: args.model,
        thinking: args.thinking,
        files: args.files,
        sessionId: name,
        history,
        codeOnly: args.code,
      },
      io,
      args.noStream,
    );
    const assembled = streamed.assembled;
    const settled = await settleTurn(
      assembled,
      streamed.writtenLines,
      streamed.atNewline,
      markdown,
      io,
      args.code,
    );
    lastText = settled.display;
    lastPainted = settled.painted;
    lastGlowLines = settled.glowLines;
    faded = settled.faded;
    turns++;
    history.push({ role: "user", text: prompt }, { role: "assistant", text: assembled });
    if (name) {
      sessionFile = await appendTurn(name, prompt, assembled, dataDir);
    }

    if (args.code) break;
    const cursor = await io.queryCursor?.();
    const chipY = cursor ? Math.max(1, cursor.y - 1) : 1;
    const boxes = layoutChips(DEFAULT_CHIPS, 1, chipY);
    io.write(`${renderChipRow(boxes)}\n`);
    const key = await io.readKey?.();
    if (!key) break;
    action = actionFromInput(DEFAULT_CHIPS, boxes, key) ?? undefined;
    prompt = action ? nextPrompt(action, original) : null;
    if (prompt) io.write("\n");
  }

  return {
    text: lastText,
    paintedLines: lastPainted,
    glowLines: lastGlowLines,
    faded,
    action,
    sessionFile,
    turns,
  };
}
