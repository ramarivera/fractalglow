import { expect, test } from "bun:test";
import { FakeEngine } from "./engine-fake.ts";
import { buildOmpSessionOptions } from "./engine-omp.ts";

test("fake engine streams then done", async () => {
  const engine = new FakeEngine(["h", "i"]);
  const events = [];
  for await (const event of engine.stream({
    prompt: "hi",
    model: "x",
    thinking: "low",
    files: [],
    history: [],
    codeOnly: false,
  })) {
    events.push(event);
  }
  expect(events).toEqual([
    { type: "text_delta", text: "h" },
    { type: "text_delta", text: "i" },
    { type: "done" },
  ]);
});

test("stripped OMP options", () => {
  const options = buildOmpSessionOptions();
  expect(options.restrictToolNames).toBe(true);
  expect(options.toolNames).toEqual([]);
  expect(options.enableMCP).toBe(false);
  expect(options.disableExtensionDiscovery).toBe(true);
  expect(options.enableLsp).toBe(false);
  expect(options.modelSelector).toBe("omp-gateway/openai-codex/gpt-5.6-luna");
  expect(options.thinkingLevel).toBe("low");
});
