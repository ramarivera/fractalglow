import { homedir } from "node:os";
import { join } from "node:path";

export function defaultConfigDir(): string {
  return process.env.FRACTALGLOW_CONFIG_DIR ?? join(process.env.HOME ?? homedir(), ".config/fractalglow");
}

export function bundledStylesDir(): string {
  return join(import.meta.dir, "../styles");
}

export function bundledStylePath(name: string): string {
  return join(bundledStylesDir(), `${name}.json`);
}
