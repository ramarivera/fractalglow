#!/usr/bin/env bun
import { helpText, parseArgs, ParseError, VERSION } from "./cli.ts";
import { FakeEngine } from "./engine-fake.ts";
import { startFractalWait } from "./fractal.ts";
import { GlowMarkdown, IdentityMarkdown, runGlow } from "./markdown.ts";
import { runChat, type Io } from "./run.ts";
import { defaultDataDir, listSessions } from "./sessions.ts";
import { buildOmpSessionOptions } from "./engine-omp.ts";
import { runShell } from "./execute.ts";
import { queryCursorPosition, readRawEvent, readTerminalEvent } from "./tty.ts";
import { readLineTty } from "./editor.ts";
import { completeRepl, runRepl, wantsRepl } from "./repl.ts";
import { listRoles } from "./roles.ts";
import { defaultConfigDir } from "./paths.ts";
import { resolveStyle } from "./style.ts";
import { copyText } from "./clipboard.ts";
import { appendHistoryLine, loadHistory } from "./history.ts";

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
  if (args.version) {
    process.stdout.write(`fractalglow ${VERSION}\n`);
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
    const style = await resolveStyle(args.style);
    process.stdout.write(
      `model: ${args.model}\nthinking: ${args.thinking}\nstyle: ${style}\nrestrictToolNames: ${options.restrictToolNames}\nenableMCP: ${options.enableMCP}\n`,
    );
    return;
  }
  if (args.listSessions) {
    const names = await listSessions();
    for (const name of names) process.stdout.write(`${name}\n`);
    return;
  }
  if (args.listRoles) {
    const names = await listRoles();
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

  const style = await resolveStyle(args.style);
  const markdown =
    process.env.FRACTALGLOW_MARKDOWN === "identity" || process.env.CHATOY_MARKDOWN === "identity"
      ? new IdentityMarkdown()
      : new GlowMarkdown("glow", runGlow, style);
  const tty = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const stdinText = await readStdin();
  const dataDir = defaultDataDir();
  const configDir = defaultConfigDir();
  const write = (text: string) => process.stdout.write(text);
  const hist = tty ? await loadHistory(dataDir) : [];
  const roleNames = tty ? await listRoles(configDir) : [];
  const sessionNames = tty ? await listSessions(dataDir) : [];
  const io: Io = {
    write,
    width: process.stdout.columns || 80,
    stdinText,
    animate: Boolean(process.stdout.isTTY),
    readKey: tty ? () => readTerminalEvent(process.stdin, process.stdout) : undefined,
    readLine: tty
      ? async (prompt = "> ") => {
          const line = await readLineTty(
            () => readRawEvent(process.stdin),
            write,
            hist,
            (buffer) => completeRepl(buffer, { roles: roleNames, sessions: sessionNames }),
            prompt,
          );
          if (line?.trim()) {
            hist.push(line);
            await appendHistoryLine(line, dataDir);
          }
          return line;
        }
      : undefined,
    queryCursor: tty ? () => queryCursorPosition(process.stdin, process.stdout) : undefined,
    runCommand: (command) => runShell(command),
    copy: (text) => copyText(text),
  };

  if (wantsRepl(args, tty, stdinText)) {
    await runRepl(args, engine, markdown, io, { configDir, dataDir });
    return;
  }

  await runChat(args, engine, markdown, io, dataDir, { configDir });
}

async function makeOmp() {
  const { OmpEngine } = await import("./engine-omp.ts");
  return new OmpEngine();
}

await main();
