/**
 * chat.ts — Streaming chat via Claude
 *
 * Returns a ReadableStream of text deltas suitable for Next.js Route Handlers
 * that stream responses to the browser.
 *
 * Usage in a Route Handler:
 * ```ts
 * import { streamChat } from "@illuminate/ai";
 *
 * export async function POST(req: Request) {
 *   const { messages } = await req.json();
 *   const stream = await streamChat({ system: "You are a meat processing assistant.", messages });
 *   return new Response(stream, {
 *     headers: { "Content-Type": "text/plain; charset=utf-8" },
 *   });
 * }
 * ```
 */
import Anthropic from "@anthropic-ai/sdk";
import { getClient, DEFAULT_MODEL, DEFAULT_MAX_TOKENS } from "./client";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export interface StreamChatOptions {
  system: string;
  messages: ChatMessage[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

/**
 * Returns a ReadableStream<Uint8Array> of text deltas.
 * Each chunk is a raw text string encoded as UTF-8.
 */
export async function streamChat(options: StreamChatOptions): Promise<ReadableStream<Uint8Array>> {
  const client = getClient();
  const {
    system,
    messages,
    model = DEFAULT_MODEL,
    maxTokens = DEFAULT_MAX_TOKENS,
    temperature = 0.7,
  } = options;

  const anthropicMessages: Anthropic.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const stream = await client.messages.stream({
    model,
    max_tokens: maxTokens,
    temperature,
    system,
    messages: anthropicMessages,
  });

  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for await (const event of stream) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          controller.enqueue(encoder.encode(event.delta.text));
        }
      }
      controller.close();
    },
    cancel() {
      stream.controller.abort();
    },
  });
}

/**
 * Non-streaming version — returns the full response text.
 * Use this for server-side processing where you need the complete response.
 */
export async function chat(options: StreamChatOptions): Promise<string> {
  const client = getClient();
  const {
    system,
    messages,
    model = DEFAULT_MODEL,
    maxTokens = DEFAULT_MAX_TOKENS,
    temperature = 0.7,
  } = options;

  const anthropicMessages: Anthropic.MessageParam[] = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const response = await client.messages.create({
    model,
    max_tokens: maxTokens,
    temperature,
    system,
    messages: anthropicMessages,
  });

  return response.content
    .filter((block) => block.type === "text")
    .map((block) => (block as { type: "text"; text: string }).text)
    .join("");
}
