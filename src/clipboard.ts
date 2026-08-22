export async function copyText(
  text: string,
  spawn: (cmd: string[], input: string) => Promise<number> = spawnCopy,
): Promise<boolean> {
  const candidates = [["wl-copy"], ["pbcopy"], ["xclip", "-selection", "clipboard"]];
  for (const cmd of candidates) {
    try {
      const code = await spawn(cmd, text);
      if (code === 0) return true;
    } catch {
      continue;
    }
  }
  return false;
}

async function spawnCopy(cmd: string[], input: string): Promise<number> {
  const proc = Bun.spawn(cmd, { stdin: "pipe", stdout: "ignore", stderr: "ignore" });
  proc.stdin.write(input);
  proc.stdin.end();
  return proc.exited;
}
