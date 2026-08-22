import { basename } from "node:path";
import type { Chip } from "./chips.ts";
import { extractCode } from "./markdown.ts";

export const EXECUTE_CHIPS: Chip[] = [
  { id: "run", label: "run", key: "y" },
  { id: "revise", label: "revise", key: "r" },
  { id: "skip", label: "skip", key: "n" },
];

export function executeSystemPrompt(shell = process.env.SHELL ?? "/bin/sh", platform = process.platform): string {
  return [
    "You are a shell assistant.",
    `OS: ${platform}`,
    `Shell: ${basename(shell)}`,
    "Convert the user's request into a single command for that shell.",
    "Output only the command. No explanation. One fenced block is allowed.",
  ].join("\n");
}

export function extractCommand(text: string): string {
  const body = extractCode(text).trim();
  return body
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0 && !line.trim().startsWith("#"))
    .join("\n")
    .trim();
}

export type ShellResult = {
  code: number;
  stdout: string;
  stderr: string;
};

export async function runShell(
  command: string,
  shell = process.env.SHELL ?? "/bin/sh",
): Promise<ShellResult> {
  const proc = Bun.spawn([shell, "-c", command], {
    stdout: "pipe",
    stderr: "pipe",
    stdin: "ignore",
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { code, stdout, stderr };
}
