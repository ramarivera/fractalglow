import { mkdir, readdir, appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ChatTurn } from "./engine.ts";

export type SessionRecord = {
  role: "user" | "assistant";
  text: string;
  at: string;
};

export function defaultDataDir(): string {
  return (
    process.env.FRACTALGLOW_DATA_DIR ??
    process.env.CHATOY_DATA_DIR ??
    join(process.env.HOME ?? ".", ".local/share/fractalglow")
  );
}

export function sessionPath(name: string, dataDir = defaultDataDir()): string {
  return join(dataDir, "sessions", `${name}.jsonl`);
}

export async function appendTurn(
  name: string,
  user: string,
  assistant: string,
  dataDir = defaultDataDir(),
): Promise<string> {
  const file = sessionPath(name, dataDir);
  await mkdir(join(dataDir, "sessions"), { recursive: true });
  const at = new Date().toISOString();
  const lines = [
    JSON.stringify({ role: "user", text: user, at } satisfies SessionRecord),
    JSON.stringify({ role: "assistant", text: assistant, at } satisfies SessionRecord),
  ];
  await appendFile(file, `${lines.join("\n")}\n`);
  return file;
}

export async function loadSession(name: string, dataDir = defaultDataDir()): Promise<SessionRecord[]> {
  try {
    const text = await readFile(sessionPath(name, dataDir), "utf8");
    const records: SessionRecord[] = [];
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      records.push(JSON.parse(line) as SessionRecord);
    }
    return records;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") return [];
    throw error;
  }
}

export function formatHistoryPrompt(history: ChatTurn[], prompt: string): string {
  if (history.length === 0) return prompt;
  const prior = history
    .map((turn) => `${turn.role === "user" ? "User" : "Assistant"}: ${turn.text}`)
    .join("\n\n");
  return `${prior}\n\nUser: ${prompt}`;
}

export function sessionName(session: string | true | undefined, noSession: boolean): string | undefined {
  if (noSession) return undefined;
  if (session === true) return "default";
  return session;
}

export async function writeSession(
  name: string,
  records: SessionRecord[],
  dataDir = defaultDataDir(),
): Promise<string> {
  const file = sessionPath(name, dataDir);
  await mkdir(join(dataDir, "sessions"), { recursive: true });
  const body = records.map((record) => JSON.stringify(record)).join("\n");
  await writeFile(file, body ? `${body}\n` : "");
  return file;
}

export async function dropLastTurn(name: string, dataDir = defaultDataDir()): Promise<SessionRecord[]> {
  const records = await loadSession(name, dataDir);
  if (records.at(-1)?.role === "assistant") records.pop();
  if (records.at(-1)?.role === "user") records.pop();
  await writeSession(name, records, dataDir);
  return records;
}

export async function listSessions(dataDir = defaultDataDir()): Promise<string[]> {
  const dir = join(dataDir, "sessions");
  try {
    const names = await readdir(dir);
    return names.filter((name) => name.endsWith(".jsonl")).map((name) => name.slice(0, -6)).sort();
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") return [];
    throw error;
  }
}
