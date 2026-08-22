#!/usr/bin/env bun
import { helpText, parseArgs, ParseError } from "./cli.ts";
import { FakeEngine } from "./engine-fake.ts";
import { startFractalWait } from "./fractal.ts";
import { GlowMarkdown, IdentityMarkdown } from "./markdown.ts";
import { runChat } from "./run.ts";
import { defaultDataDir, listSessions } from "./sessions.ts";
import { buildOmpSessionOptions } from "./engine-omp.ts";
import { queryCursorPosition, readTerminalEvent } from "./tty.ts";

async function readStdin(): Promise<string | undefined> {
  if (process.stdin.isTTY) return undefined;
  const text = await Bun.stdin.text();
  return text.trim() ? text : undefined;
}

async function main(): Promise<void> {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    const message = error instanceof ParseError ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
    return;
  }

  if (args.help) {
    process.stdout.write(helpText());
    return;
  }
  if (args.demoFractal) {
    const wait = startFractalWait((text) => process.stdout.write(text), {
      width: process.stdout.columns || 80,
      rows: 14,
    });
    await Bun.sleep(5000);
    wait.stop();
    return;
  }
  if (args.info) {
    const options = buildOmpSessionOptions({
      model: args.model,
      thinking: args.thinking,
      prompt: "",
      files: [],
      history: [],
      codeOnly: false,
    });
    process.stdout.write(
      `model: ${args.model}\nthinking: ${args.thinking}\nrestrictToolNames: ${options.restrictToolNames}\nenableMCP: ${options.enableMCP}\n`,
    );
    return;
  }
  if (args.listSessions) {
    const names = await listSessions();
    for (const name of names) process.stdout.write(`${name}\n`);
    return;
  }

  const engine =
    process.env.FRACTALGLOW_ENGINE === "fake" || process.env.CHATOY_ENGINE === "fake"
      ? new FakeEngine(["pong"])
      : await makeOmp();
  if (args.listModels) {
    const models = (await engine.listModels?.()) ?? [];
    for (const model of models) process.stdout.write(`${model}\n`);
    return;
  }

  const markdown =
    process.env.FRACTALGLOW_MARKDOWN === "identity" || process.env.CHATOY_MARKDOWN === "identity"
      ? new IdentityMarkdown()
      : new GlowMarkdown();
  const tty = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  await runChat(
    args,
    engine,
    markdown,
    {
      write: (text) => process.stdout.write(text),
      width: process.stdout.columns || 80,
      stdinText: await readStdin(),
      animate: Boolean(process.stdout.isTTY),
      readKey: tty
        ? () => readTerminalEvent(process.stdin, process.stdout)
        : undefined,
      queryCursor: tty ? () => queryCursorPosition(process.stdin, process.stdout) : undefined,
    },
    defaultDataDir(),
  );
}

async function makeOmp() {
  const { OmpEngine } = await import("./engine-omp.ts");
  return new OmpEngine();
}

await main();
