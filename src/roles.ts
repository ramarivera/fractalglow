import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { defaultConfigDir } from "./paths.ts";

export const INPUT_PLACEHOLDER = "__INPUT__";

export type Role = {
  name: string;
  prompt: string;
  model?: string;
  thinking?: string;
};

export function rolesDir(configDir = defaultConfigDir()): string {
  return join(configDir, "roles");
}

export function parseRole(name: string, content: string): Role {
  const trimmed = content.replace(/^\uFEFF/, "").trim();
  if (!trimmed.startsWith("---")) {
    return { name, prompt: trimmed };
  }
  const after = trimmed.slice(3);
  const close = after.match(/\r?\n---[ \t]*\r?\n/);
  if (!close || close.index === undefined) {
    return { name, prompt: trimmed };
  }
  const yaml = after.slice(0, close.index).trim();
  const prompt = after.slice(close.index + close[0].length).trim();
  const meta: Record<string, string> = {};
  for (const line of yaml.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z][A-Za-z0-9_-]*):\s*(.*?)\s*$/);
    if (!match) continue;
    meta[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
  return {
    name,
    prompt,
    model: meta.model || undefined,
    thinking: meta.thinking || undefined,
  };
}

export function applyRolePrompt(role: Role, userText: string): { prompt: string; systemPrompt?: string } {
  if (role.prompt.includes(INPUT_PLACEHOLDER)) {
    return { prompt: role.prompt.split(INPUT_PLACEHOLDER).join(userText) };
  }
  return { prompt: userText, systemPrompt: role.prompt };
}

export async function listRoles(configDir = defaultConfigDir()): Promise<string[]> {
  try {
    const names = await readdir(rolesDir(configDir));
    return names
      .filter((name) => name.endsWith(".md"))
      .map((name) => name.slice(0, -3))
      .sort();
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") return [];
    throw error;
  }
}

export async function loadRole(name: string, configDir = defaultConfigDir()): Promise<Role> {
  const file = join(rolesDir(configDir), `${name}.md`);
  try {
    const text = await readFile(file, "utf8");
    return parseRole(name, text);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ENOENT") throw new Error(`unknown role: ${name}`);
    throw error;
  }
}
