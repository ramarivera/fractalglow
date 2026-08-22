import { access } from "node:fs/promises";
import { join } from "node:path";
import { bundledStylePath, defaultConfigDir } from "./paths.ts";

export const GLOW_BUILTIN_STYLES = [
  "auto",
  "dark",
  "light",
  "ascii",
  "dracula",
  "notty",
  "pink",
  "tokyo-night",
] as const;

export const DEFAULT_STYLE = "fractalglow";

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function resolveStyle(
  name = DEFAULT_STYLE,
  configDir = defaultConfigDir(),
): Promise<string> {
  if ((GLOW_BUILTIN_STYLES as readonly string[]).includes(name)) return name;
  if (await exists(name)) return name;
  const fromConfig = join(configDir, "styles", `${name}.json`);
  if (await exists(fromConfig)) return fromConfig;
  const bundled = bundledStylePath(name);
  if (await exists(bundled)) return bundled;
  return name;
}
