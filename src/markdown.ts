export interface MarkdownRenderer {
  render(markdown: string, width: number): Promise<string>;
  setStyle?(style: string): void;
}

export function extractCode(markdown: string): string {
  const blocks = [...markdown.matchAll(/```(?:[^\n]*)\n([\s\S]*?)```/g)].map((match) => match[1].replace(/\n$/, ""));
  if (blocks.length > 0) return blocks.join("\n\n");
  return markdown;
}

export class IdentityMarkdown implements MarkdownRenderer {
  async render(markdown: string, _width: number): Promise<string> {
    return markdown;
  }
}

export class GlowMarkdown implements MarkdownRenderer {
  constructor(
    private readonly glowBin = "glow",
    private readonly run: (cmd: string[], input: string) => Promise<string> = runGlow,
    public style = "dark",
  ) {}

  setStyle(style: string): void {
    this.style = style;
  }

  async render(markdown: string, width: number): Promise<string> {
    const w = Math.max(20, Math.min(width, 120));
    return this.run([this.glowBin, "-s", this.style, "-w", String(w)], markdown);
  }
}

export async function runGlow(cmd: string[], input: string): Promise<string> {
  const proc = Bun.spawn(cmd, {
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
  proc.stdin.write(input);
  proc.stdin.end();
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0) {
    throw new Error(`glow failed (${code}): ${stderr.trim()}`);
  }
  return stdout.replace(/\n$/, "");
}
