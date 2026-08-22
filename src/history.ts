import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { defaultDataDir } from "./sessions.ts";

export function historyPath(dataDir = defaultDataDir()): string {
  return join(dataDir, "history");
}

export async function loadHistory(dataDir = defaultDataDir()): Promise<string[]> {
  try {
    const text = await readFile(historyPath(dataDir), "utf8");
    return text.split("\n").filter((line) => line.length > 0);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") return [];
    throw error;
  }
}

export async function appendHistoryLine(line: string, dataDir = defaultDataDir()): Promise<void> {
  if (!line.trim()) return;
  await mkdir(dataDir, { recursive: true });
  await appendFile(historyPath(dataDir), `${line}\n`);
}