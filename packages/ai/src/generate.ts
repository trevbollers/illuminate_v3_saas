/**
 * generate.ts — Structured JSON generation via Claude
 *
 * Use this when you need Claude to return a well-typed object (product config,
 * MRP plan, pricing suggestion, etc.) rather than free-form text.
 */
import { getClient, DEFAULT_MODEL, DEFAULT_MAX_TOKENS } from "./client";

export interface GenerateOptions {
  /** The system prompt that describes the task and output format */
  system: string;
  /** The user message / data to process */
  prompt: string;
  /** Optional model override */
  model?: string;
  /** Optional max tokens override */
  maxTokens?: number;
  /** Temperature 0–1. Default 0 for structured output (deterministic). */
  temperature?: number;
}

export interface GenerateResult<T> {
  data: T;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

/**
 * Ask Claude to return a JSON object matching type T.
 *
 * The system prompt should instruct Claude to respond ONLY with valid JSON —
 * no markdown fences, no explanation. Example:
 *
 * ```ts
 * const result = await generateJSON<ProductConfig>({
 *   system: "You are a meat product configurator. Return ONLY a JSON object matching the ProductConfig schema.",
 *   prompt: `Create a config for: ${description}`,
 * });
 * ```
 */
export async function generateJSON<T = unknown>(
  options: GenerateOptions
): Promise<GenerateResult<T>> {
  const client = getClient();
  const {
    system,
    prompt,
    model = DEFAULT_MODEL,
    maxTokens = DEFAULT_MAX_TOKENS,
    temperature = 0,
  } = options;

  const message = await client.messages.create({
    model,
    max_tokens: maxTokens,
    temperature,
    system,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content
    .filter((block) => block.type === "text")
    .map((block) => (block as { type: "text"; text: string }).text)
    .join("");

  // Strip any accidental markdown fences (```json ... ```)
  const cleaned = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();

  let data: T;
  try {
    data = JSON.parse(cleaned) as T;
  } catch {
    throw new Error(
      `Claude returned invalid JSON. Raw response:\n${raw}`
    );
  }

  return {
    data,
    usage: {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
    },
  };
}

/**
 * Ask Claude to return plain text (no JSON parsing).
 * Useful for summaries, descriptions, or freeform analysis.
 */
export async function generateText(
  options: GenerateOptions
): Promise<{ text: string; usage: { inputTokens: number; outputTokens: number } }> {
  const client = getClient();
  const {
    system,
    prompt,
    model = DEFAULT_MODEL,
    maxTokens = DEFAULT_MAX_TOKENS,
    temperature = 0.7,
  } = options;

  const message = await client.messages.create({
    model,
    max_tokens: maxTokens,
    temperature,
    system,
    messages: [{ role: "user", content: prompt }],
  });

  const text = message.content
    .filter((block) => block.type === "text")
    .map((block) => (block as { type: "text"; text: string }).text)
    .join("");

  return {
    text,
    usage: {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
    },
  };
}
