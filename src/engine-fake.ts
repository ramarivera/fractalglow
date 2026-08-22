import type { ChatEngine, ChatEvent, ChatRequest } from "./engine.ts";

export class FakeEngine implements ChatEngine {
  private turn = 0;
  private readonly turns: string[][];
  lastPrompt = "";
  lastRequest: ChatRequest | undefined;

  constructor(chunks: string[] | string[][]) {
    this.turns = Array.isArray(chunks[0]) ? (chunks as string[][]) : [chunks as string[]];
  }

  async *stream(request: ChatRequest): AsyncIterable<ChatEvent> {
    this.lastRequest = request;
    this.lastPrompt = request.prompt;
    const chunks = this.turns[Math.min(this.turn, this.turns.length - 1)] ?? [];
    this.turn++;
    for (const text of chunks) {
      yield { type: "text_delta", text };
    }
    yield { type: "done" };
  }

  async listModels(): Promise<string[]> {
    return ["omp-gateway/openai-codex/gpt-5.6-luna"];
  }
}
