export type ChatEvent =
  | { type: "text_delta"; text: string }
  | { type: "done" }
  | { type: "error"; message: string };

export type ChatTurn = {
  role: "user" | "assistant";
  text: string;
};

export type ChatRequest = {
  prompt: string;
  systemPrompt?: string;
  model: string;
  thinking: string;
  files: string[];
  sessionId?: string;
  history: ChatTurn[];
  codeOnly: boolean;
};

export interface ChatEngine {
  stream(request: ChatRequest): AsyncIterable<ChatEvent>;
  listModels?(): Promise<string[]>;
}
