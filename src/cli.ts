export const DEFAULT_MODEL = "omp-gateway/openai-codex/gpt-5.6-luna";
export const DEFAULT_THINKING = "low";

export type ParsedArgs = {
  help: boolean;
  model: string;
  thinking: string;
  systemPrompt?: string;
  session?: string | true;
  noSession: boolean;
  noStream: boolean;
  code: boolean;
  files: string[];
  listModels: boolean;
  listSessions: boolean;
  info: boolean;
  demoFractal: boolean;
  messages: string[];
};

export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

const STRING_FLAGS = new Map<string, keyof Pick<ParsedArgs, "model" | "thinking" | "systemPrompt">>([
  ["--model", "model"],
  ["-m", "model"],
  ["--thinking", "thinking"],
  ["--prompt", "systemPrompt"],
]);

export function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    help: false,
    model: DEFAULT_MODEL,
    thinking: DEFAULT_THINKING,
    noSession: false,
    noStream: false,
    code: false,
    files: [],
    listModels: false,
    listSessions: false,
    info: false,
    demoFractal: false,
    messages: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      result.help = true;
      continue;
    }
    if (arg === "--no-session") {
      result.noSession = true;
      continue;
    }
    if (arg === "--no-stream" || arg === "-S") {
      result.noStream = true;
      continue;
    }
    if (arg === "--code" || arg === "-c") {
      result.code = true;
      continue;
    }
    if (arg === "--list-models") {
      result.listModels = true;
      continue;
    }
    if (arg === "--list-sessions") {
      result.listSessions = true;
      continue;
    }
    if (arg === "--info") {
      result.info = true;
      continue;
    }
    if (arg === "--demo-fractal") {
      result.demoFractal = true;
      continue;
    }
    if (arg === "--session" || arg === "-s") {
      const next = argv[i + 1];
      if (next && !next.startsWith("-")) {
        result.session = next;
        i++;
      } else {
        result.session = true;
      }
      continue;
    }
    if (arg === "--file" || arg === "-f") {
      const next = argv[++i];
      if (!next) throw new ParseError(`${arg} requires a path`);
      result.files.push(next);
      continue;
    }
    const stringKey = STRING_FLAGS.get(arg);
    if (stringKey) {
      const next = argv[++i];
      if (!next) throw new ParseError(`${arg} requires a value`);
      if (stringKey === "model") result.model = next;
      else if (stringKey === "thinking") result.thinking = next;
      else result.systemPrompt = next;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new ParseError(`unknown flag: ${arg}`);
    }
    result.messages.push(arg);
  }

  return result;
}

export function joinPrompt(messages: string[], stdinText?: string): string {
  const parts = [...messages];
  const trimmed = stdinText?.trim();
  if (trimmed) parts.push(trimmed);
  return parts.join(" ").trim();
}

export function helpText(): string {
  return `fractalglow — glamorous OMP-backed chat

Usage:
  fractalglow [flags] [prompt...]

Flags:
  -m, --model <id>       Model (default: ${DEFAULT_MODEL})
      --thinking <lvl>   off|minimal|low|medium|high|xhigh (default: ${DEFAULT_THINKING})
      --prompt <text>    System prompt
  -s, --session [name]   Named local session
      --no-session       Do not persist
  -S, --no-stream        Buffer the turn, then print
  -c, --code             Code-only output, no chips
  -f, --file <path>      Attach a file (repeatable)
      --list-models      List OMP models and exit
      --list-sessions    List local sessions and exit
      --info             Print config and exit
      --demo-fractal     Play a Julia-set wait animation and exit
  -h, --help             Show this help
`;
}
