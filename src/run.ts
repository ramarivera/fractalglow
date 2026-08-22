import { readFile } from "node:fs/promises";
import type { ChatEngine } from "./engine.ts";
import type { ParsedArgs } from "./cli.ts";
import { joinPrompt } from "./cli.ts";
import { emptyStream, finishTurn, ingestDelta } from "./stream.ts";
import { visibleLineCount } from "./rainbow.ts";
import { fractalLine, startFractalWait } from "./fractal.ts";
import { createSpring, stepSpring } from "./spring.ts";
import type { MarkdownRenderer } from "./markdown.ts";
import { DEFAULT_CHIPS, actionFromInput, layoutChips, renderChipRow } from "./chips.ts";
import { appendTurn } from "./sessions.ts";

export type Io = {
  write: (text: string) => void;
  width: number;
  stdinText?: string;
  readKey?: () => Promise<string | null>;
  animate?: boolean;
};

export type RunResult = {
  text: string;
  paintedLines: number;
  glowLines: number;
  faded: boolean;
  action?: string;
  sessionFile?: string;
};

export async function loadFiles(paths: string[]): Promise<string> {
  const bodies: string[] = [];
  for (const path of paths) {
    bodies.push(`<file path="${path}">\n${await readFile(path, "utf8")}\n</file>`);
  }
  return bodies.join("\n");
}

export async function runChat(
  args: ParsedArgs,
  engine: ChatEngine,
  markdown: MarkdownRenderer,
  io: Io,
  dataDir?: string,
): Promise<RunResult> {
  const attached = args.files.length > 0 ? await loadFiles(args.files) : "";
  const prompt = [joinPrompt(args.messages, io.stdinText), attached].filter(Boolean).join("\n\n");
  if (!prompt && !args.listModels && !args.listSessions && !args.info && !args.help) {
    throw new Error("prompt required");
  }

  let stream = emptyStream();
  let assembled = "";
  const request = {
    prompt,
    systemPrompt: args.systemPrompt,
    model: args.model,
    thinking: args.thinking,
    files: args.files,
    sessionId: typeof args.session === "string" ? args.session : undefined,
    codeOnly: args.code,
  };

  const wait = io.animate ? startFractalWait(io.write, { width: io.width }) : null;
  let firstToken = true;
  try {
    if (args.noStream) {
      for await (const event of engine.stream(request)) {
        if (event.type === "text_delta") assembled += event.text;
        if (event.type === "error") throw new Error(event.message);
      }
    } else {
      for await (const event of engine.stream(request)) {
        if (event.type === "error") throw new Error(event.message);
        if (event.type !== "text_delta") continue;
        if (firstToken) {
          wait?.stop();
          firstToken = false;
        }
        assembled += event.text;
        const tick = ingestDelta(stream, event.text);
        stream = tick.state;
        const open = tick.ticks.find((item) => item.type === "open");
        if (open && open.type === "open") {
          io.write(`\r${fractalLine(open.text, assembled.length / 24)}`);
        }
      }
    }
  } finally {
    wait?.stop();
  }

  const finished = finishTurn(stream);
  const markdownSource = assembled || finished.markdown;
  const painted = visibleLineCount(markdownSource);
  const glow = await markdown.render(markdownSource, io.width);
  const glowLines = visibleLineCount(glow);
  const faded = painted === glowLines && painted > 0;
  if (faded) {
    const spring = createSpring();
    let state = { pos: 0, vel: 0 };
    for (let i = 0; i < 8; i++) {
      state = stepSpring(spring, state, 1, 1 / 30);
    }
  }
  io.write(`\n${glow}\n`);

  let action: string | undefined;
  if (!args.code) {
    const boxes = layoutChips(DEFAULT_CHIPS, 1, glowLines + 2);
    io.write(`${renderChipRow(boxes)}\n`);
    const key = await io.readKey?.();
    if (key) action = actionFromInput(DEFAULT_CHIPS, boxes, key) ?? undefined;
  }

  let sessionFile: string | undefined;
  if (!args.noSession && typeof args.session === "string") {
    sessionFile = await appendTurn(args.session, prompt, markdownSource, dataDir);
  }

  return { text: markdownSource, paintedLines: painted, glowLines, faded, action, sessionFile };
}
