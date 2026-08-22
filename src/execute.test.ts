import { expect, test } from "bun:test";
import { executeSystemPrompt, extractCommand } from "./execute.ts";

test("extractCommand unwraps a fenced block", () => {
  expect(extractCommand("sure\n```sh\nls -la\n```\n")).toBe("ls -la");
});

test("extractCommand drops comment lines", () => {
  expect(extractCommand("# nope\necho hi\n")).toBe("echo hi");
});

test("system prompt names os and shell", () => {
  const prompt = executeSystemPrompt("/usr/bin/nu", "linux");
  expect(prompt).toContain("OS: linux");
  expect(prompt).toContain("Shell: nu");
  expect(prompt).toContain("Output only the command");
});
