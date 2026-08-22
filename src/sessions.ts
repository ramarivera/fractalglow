import { mkdir, readdir, appendFile } from "node:fs/promises";
import { join } from "node:path";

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
