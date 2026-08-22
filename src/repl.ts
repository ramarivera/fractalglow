import type { ChatEngine, ChatTurn } from "./engine.ts";
import type { ParsedArgs } from "./cli.ts";
import type { MarkdownRenderer } from "./markdown.ts";
import { runChat, type Io, type RunResult } from "./run.ts";
import { dropLastTurn } from "./sessions.ts";
import { loadRole } from "./roles.ts";
import { resolveStyle } from "./style.ts";

export const REPL_COMMANDS = [
  ".help",
  ".exit",
  ".quit",
  ".file",
  ".undo",
  ".copy",
  ".set",
  ".role",
  ".session",
  ".model",
  ".history",
  ".info",
] as const;

export const SET_KEYS = ["model", "thinking", "style", "prompt"] as const;

export type ReplLine =
  | { type: "chat"; text: string }
  | { type: "command"; name: string; args: string };

export type ReplState = {
  model: string;
  thinking: string;
  style: string;
  systemPrompt?: string;
  role?: string;
  session?: string;
  noSession: boolean;
  files: string[];
  history: ChatTurn[];
  lastText: string;
  submitted: string[];
};

export function wantsRepl(
  args: ParsedArgs,
  tty: boolean,
  stdinText?: string,
): boolean {
  if (!tty) return false;
  if (
    args.help ||
    args.version ||
    args.info ||
    args.listModels ||
    args.listSessions ||
    args.listRoles ||
    args.demoFractal
  ) {
    return false;
  }
  if (args.execute || args.code) return false;
  if (args.messages.length > 0) return false;
  if (args.files.length > 0) return false;
  if (stdinText?.trim()) return false;
  return true;
}

export function parseReplLine(line: string): ReplLine {
  const match = line.match(/^\s*(\.\S*)\s*(.*)$/);
  if (!match) return { type: "chat", text: line };
  return { type: "command", name: match[1], args: match[2].trim() };
}

export function completeRepl(
  buffer: string,
  extras: { roles?: string[]; sessions?: string[] } = {},
): string[] {
  if (!buffer.startsWith(".")) return [];
  const space = buffer.indexOf(" ");
  if (space === -1) {
    return REPL_COMMANDS.filter((name) => name.startsWith(buffer)).slice();
  }
  const cmd = buffer.slice(0, space);
  const rest = buffer.slice(space + 1);
  if (cmd === ".set") {
    const partial = rest.split(/\s+/)[0] ?? "";
    if (rest.includes(" ") && rest.trim() !== partial) return [];
    return SET_KEYS.filter((key) => key.startsWith(partial)).map((key) => `.set ${key}`);
  }
  if (cmd === ".role") {
    return (extras.roles ?? [])
      .filter((name) => name.startsWith(rest))
      .map((name) => `.role ${name}`);
  }
  if (cmd === ".session") {
    return (extras.sessions ?? [])
      .filter((name) => name.startsWith(rest))
      .map((name) => `.session ${name}`);
  }
  return [];
}

export function replHelp(): string {
  return [
    ".help                   Show this help",
    ".info                   Show model, role, session, style",
    ".model <id>             Switch model",
    ".role [name]            Switch role",
    ".session [name]         Start or join a session",
    ".file <path> [-- text]  Attach a file, optionally send text",
    ".set [key value]        model | thinking | style | prompt",
    ".undo                   Drop the last turn",
    ".copy                   Copy last reply",
    ".history [query]        Search submitted lines",
    ".exit / .quit           Leave the REPL",
    "",
    "Type ::: to start multi-line input, ::: again to send.",
    "Tab completes commands. Ctrl+R searches history.",
  ].join("\n");
}

export function initialReplState(args: ParsedArgs): ReplState {
  return {
    model: args.model,
    thinking: args.thinking,
    style: args.style,
    systemPrompt: args.systemPrompt,
    role: args.role,
    session: typeof args.session === "string" ? args.session : args.session ? "default" : undefined,
    noSession: args.noSession || !args.session,
    files: [],
    history: [],
    lastText: "",
    submitted: [],
  };
}

export async function collectMultiline(
  first: string,
  readLine: (prompt?: string) => Promise<string | null>,
): Promise<string | null> {
  if (first.trim() !== ":::") return first;
  const parts: string[] = [];
  while (true) {
    const line = await readLine();
    if (line === null) return parts.join("\n");
    if (line.trim() === ":::") return parts.join("\n");
    parts.push(line);
  }
}

export async function applyReplCommand(
  state: ReplState,
  name: string,
  args: string,
  io: Io,
  dirs?: { configDir?: string; dataDir?: string },
): Promise<{ state: ReplState; exit?: boolean; chat?: { prompt: string; files: string[] } }> {
  switch (name) {
    case ".help":
      io.write(`${replHelp()}\n`);
      return { state };
    case ".exit":
    case ".quit":
      return { state, exit: true };
    case ".info":
      io.write(
        `model: ${state.model}\nthinking: ${state.thinking}\nstyle: ${state.style}\nrole: ${state.role ?? "-"}\nsession: ${state.session ?? "-"}\n`,
      );
      return { state };
    case ".model":
      if (!args) {
        io.write("Usage: .model <id>\n");
        return { state };
      }
      return { state: { ...state, model: args } };
    case ".role":
      if (!args) {
        io.write("Usage: .role <name>\n");
        return { state };
      }
      try {
        const role = await loadRole(args, dirs?.configDir);
        return {
          state: {
            ...state,
            role: args,
            systemPrompt: role.prompt.includes("__INPUT__") ? undefined : role.prompt,
            model: role.model ?? state.model,
            thinking: role.thinking ?? state.thinking,
          },
        };
      } catch (error) {
        io.write(`${error instanceof Error ? error.message : String(error)}\n`);
        return { state };
      }
    case ".session":
      if (!args) {
        io.write("Usage: .session <name>\n");
        return { state };
      }
      return { state: { ...state, session: args, noSession: false } };
    case ".set": {
      if (!args) {
        io.write(
          `model: ${state.model}\nthinking: ${state.thinking}\nstyle: ${state.style}\nprompt: ${state.systemPrompt ?? ""}\n`,
        );
        return { state };
      }
      const space = args.indexOf(" ");
      const key = (space === -1 ? args : args.slice(0, space)).trim();
      const value = space === -1 ? "" : args.slice(space + 1).trim();
      if (!SET_KEYS.includes(key as (typeof SET_KEYS)[number]) || !value) {
        io.write("Usage: .set <model|thinking|style|prompt> <value>\n");
        return { state };
      }
      if (key === "model") return { state: { ...state, model: value } };
      if (key === "thinking") return { state: { ...state, thinking: value } };
      if (key === "style") return { state: { ...state, style: value } };
      return { state: { ...state, systemPrompt: value } };
    }
    case ".file": {
      if (!args) {
        io.write("Usage: .file <path> [-- text]\n");
        return { state };
      }
      const split = args.split(/\s+--\s+/);
      const files = split[0].trim().split(/\s+/).filter(Boolean);
      const text = split[1]?.trim() ?? "";
      const next = { ...state, files: [...state.files, ...files] };
      if (text) return { state: { ...next, files: [] }, chat: { prompt: text, files: next.files } };
      return { state: next };
    }
    case ".undo": {
      const history =
        state.session && !state.noSession
          ? await dropLastTurn(state.session, dirs?.dataDir)
          : state.history.slice(0, Math.max(0, state.history.length - 2));
      return { state: { ...state, history, lastText: "" } };
    }
    case ".copy":
      if (!state.lastText) {
        io.write("No chat response to copy\n");
        return { state };
      }
      if (io.copy) {
        const ok = await io.copy(state.lastText);
        io.write(ok ? "copied\n" : "clipboard unavailable\n");
      } else {
        io.write("clipboard unavailable\n");
      }
      return { state };
    case ".history": {
      const q = args.toLowerCase();
      const lines = state.submitted.filter((line) => (q ? line.toLowerCase().includes(q) : true));
      io.write(lines.length === 0 ? "(empty)\n" : `${lines.join("\n")}\n`);
      return { state };
    }
    default:
      io.write(`Unknown command. Type ".help" for additional help.\n`);
      return { state };
  }
}

export async function runRepl(
  args: ParsedArgs,
  engine: ChatEngine,
  markdown: MarkdownRenderer,
  io: Io,
  dirs?: { configDir?: string; dataDir?: string },
): Promise<ReplState> {
  if (!io.readLine) throw new Error("REPL requires a TTY");
  let state = initialReplState(args);
  io.write(`fractalglow  Type ".help" for additional help.\n`);
  while (true) {
    const first = await io.readLine();
    if (first === null) break;
    const line = await collectMultiline(first, io.readLine);
    if (line === null) break;
    if (!line.trim()) continue;
    const parsed = parseReplLine(line);
    if (parsed.type === "command") {
      const result = await applyReplCommand(state, parsed.name, parsed.args, io, dirs);
      state = result.state;
      if (result.exit) break;
      if (!result.chat) continue;
      const turn = await sendReplChat(result.chat.prompt, result.chat.files, state, args, engine, markdown, io, dirs);
      state = turn;
      continue;
    }
    state.submitted.push(line);
    state = await sendReplChat(parsed.text, state.files, { ...state, files: [] }, args, engine, markdown, io, dirs);
  }
  return state;
}

async function sendReplChat(
  prompt: string,
  files: string[],
  state: ReplState,
  args: ParsedArgs,
  engine: ChatEngine,
  markdown: MarkdownRenderer,
  io: Io,
  dirs?: { configDir?: string; dataDir?: string },
): Promise<ReplState> {
  const chatArgs: ParsedArgs = {
    ...args,
    model: state.model,
    thinking: state.thinking,
    style: state.style,
    systemPrompt: state.systemPrompt,
    role: state.role,
    session: state.session,
    noSession: state.noSession,
    files,
    messages: [prompt],
    execute: false,
    code: false,
  };
  markdown.setStyle?.(await resolveStyle(state.style, dirs?.configDir));
  const result: RunResult = await runChat(chatArgs, engine, markdown, { ...io, showChips: false, readKey: undefined }, dirs?.dataDir, {
    seedHistory: state.history,
    configDir: dirs?.configDir,
  });
  return {
    ...state,
    files: [],
    history: result.history,
    lastText: result.text,
    session: state.session,
  };
}


