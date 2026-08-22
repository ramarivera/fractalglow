import type { ChatEngine, ChatEvent, ChatRequest } from "./engine.ts";

export class FakeEngine implements ChatEngine {
  constructor(private readonly chunks: string[]) {}

  async *stream(_request: ChatRequest): AsyncIterable<ChatEvent> {
    for (const text of this.chunks) {
      yield { type: "text_delta", text };
    }
    yield { type: "done" };
  }

  async listModels(): Promise<string[]> {
    return ["omp-gateway/openai-codex/gpt-5.6-luna"];
  }
}
