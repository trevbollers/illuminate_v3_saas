/**
 * @illuminate/ai
 *
 * Anthropic Claude integration for the Illuminate SaaS platform.
 *
 * Server-only exports (Node.js / Next.js Route Handlers):
 *   import { generateJSON, generateText, streamChat, chat } from "@illuminate/ai"
 *
 * Client-side hooks (mark file/component with "use client"):
 *   import { useChat } from "@illuminate/ai/hooks"
 */

// Client (singleton)
export { getClient, DEFAULT_MODEL, DEFAULT_MAX_TOKENS } from "./client";

// Structured generation
export {
  generateJSON,
  generateText,
  type GenerateOptions,
  type GenerateResult,
} from "./generate";

// Streaming + non-streaming chat
export {
  streamChat,
  chat,
  type ChatMessage,
  type StreamChatOptions,
} from "./chat";
