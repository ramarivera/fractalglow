import type { ChatEngine, ChatEvent, ChatRequest } from "./engine.ts";
import { DEFAULT_MODEL, DEFAULT_THINKING } from "./cli.ts";
import { formatHistoryPrompt } from "./sessions.ts";

export type OmpSessionOptions = {
  toolNames: string[];
  restrictToolNames: boolean;
  enableMCP: boolean;
  disableExtensionDiscovery: boolean;
  enableLsp: boolean;
  thinkingLevel: string;
  customSystemPrompt?: string;
  modelSelector: string;
};

export function buildOmpSessionOptions(request: Partial<ChatRequest> = {}): OmpSessionOptions {
  return {
    toolNames: [],
    restrictToolNames: true,
    enableMCP: false,
    disableExtensionDiscovery: true,
    enableLsp: false,
    thinkingLevel: request.thinking ?? DEFAULT_THINKING,
    customSystemPrompt: request.systemPrompt,
    modelSelector: request.model ?? DEFAULT_MODEL,
  };
}

export class OmpEngine implements ChatEngine {
  async *stream(request: ChatRequest): AsyncIterable<ChatEvent> {
    const {
      createAgentSession,
      discoverAuthStorage,
      ModelRegistry,
      SessionManager,
      Settings,
    } = await import("@oh-my-pi/pi-coding-agent");

    const options = buildOmpSessionOptions(request);
    const authStorage = await discoverAuthStorage();
    const modelRegistry = new ModelRegistry(authStorage);
    await modelRegistry.refresh();
    const slash = options.modelSelector.indexOf("/");
    const provider = options.modelSelector.slice(0, slash);
    const id = options.modelSelector.slice(slash + 1);
    const model = modelRegistry.find(provider, id);
    if (!model) {
      yield { type: "error", message: `model not found: ${options.modelSelector}` };
      return;
    }

    const { session } = await createAgentSession({
      authStorage,
      modelRegistry,
      model,
      thinkingLevel: options.thinkingLevel as never,
      customSystemPrompt: options.customSystemPrompt ?? "You are a concise CLI assistant.",
      settings: Settings.isolated({
        "advisor.enabled": false,
        "memory.backend": "off",
        "lsp.enabled": false,
        "mcp.enableProjectConfig": false,
      }),
      sessionManager: SessionManager.inMemory(),
      toolNames: options.toolNames,
      restrictToolNames: options.restrictToolNames,
      enableMCP: options.enableMCP,
      disableExtensionDiscovery: options.disableExtensionDiscovery,
      enableLsp: options.enableLsp,
      enableIrc: false,
      skipPythonPreflight: true,
      skills: [],
      rules: [],
      contextFiles: [],
    });

    const queue: ChatEvent[] = [];
    let finished = false;
    const unsubscribe = session.subscribe((event) => {
      if (event.type === "message_update" && event.assistantMessageEvent.type === "text_delta") {
        queue.push({ type: "text_delta", text: event.assistantMessageEvent.delta });
      }
    });

    const running = session.prompt(formatHistoryPrompt(request.history, request.prompt)).then(
      () => {
        finished = true;
      },
      (error: unknown) => {
        queue.push({
          type: "error",
          message: error instanceof Error ? error.message : String(error),
        });
        finished = true;
      },
    );

    while (!finished || queue.length > 0) {
      const next = queue.shift();
      if (next) {
        yield next;
        continue;
      }
      if (!finished) await Bun.sleep(5);
    }

    await running;
    unsubscribe();
    await session.dispose();
    yield { type: "done" };
  }

  async listModels(): Promise<string[]> {
    const { discoverAuthStorage, ModelRegistry } = await import("@oh-my-pi/pi-coding-agent");
    const authStorage = await discoverAuthStorage();
    const modelRegistry = new ModelRegistry(authStorage);
    await modelRegistry.refresh();
    return modelRegistry.getAvailable().map((model) => `${model.provider}/${model.id}`);
  }
}
