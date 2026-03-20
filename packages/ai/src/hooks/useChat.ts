"use client";

/**
 * useChat — React hook for streaming AI chat in the browser
 *
 * Calls a Next.js Route Handler that returns a streaming text/plain response
 * (see chat.ts streamChat() on the server side).
 *
 * Usage:
 * ```tsx
 * const { messages, input, setInput, sendMessage, isStreaming } = useChat({
 *   apiPath: "/api/ai/chat",
 *   system: "You are a meat processing assistant.",
 * });
 * ```
 */
import { useState, useCallback, useRef } from "react";
import type { ChatMessage } from "../chat";

export interface UseChatOptions {
  /** Next.js route handler path that accepts POST { messages } and streams text */
  apiPath: string;
  /** Initial system context sent with every request */
  system?: string;
  /** Initial messages to pre-populate the chat */
  initialMessages?: ChatMessage[];
  /** Called when an error occurs */
  onError?: (error: Error) => void;
}

export interface UseChatReturn {
  messages: ChatMessage[];
  input: string;
  setInput: (value: string) => void;
  sendMessage: (content?: string) => Promise<void>;
  isStreaming: boolean;
  error: string | null;
  reset: () => void;
}

export function useChat({
  apiPath,
  system,
  initialMessages = [],
  onError,
}: UseChatOptions): UseChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content?: string) => {
      const userText = (content ?? input).trim();
      if (!userText || isStreaming) return;

      setInput("");
      setError(null);

      const userMessage: ChatMessage = { role: "user", content: userText };
      const nextMessages: ChatMessage[] = [...messages, userMessage];
      setMessages(nextMessages);
      setIsStreaming(true);

      // Placeholder for the assistant's streaming response
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      abortControllerRef.current = new AbortController();

      try {
        const res = await fetch(apiPath, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: nextMessages,
            ...(system ? { system } : {}),
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!res.ok) {
          throw new Error(`Request failed: ${res.status} ${res.statusText}`);
        }

        if (!res.body) {
          throw new Error("Response body is null");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });

          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last.role === "assistant") {
              updated[updated.length - 1] = {
                ...last,
                content: last.content + chunk,
              };
            }
            return updated;
          });
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          // User cancelled — keep whatever was streamed so far
          return;
        }
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        onError?.(err instanceof Error ? err : new Error(message));
        // Remove the empty assistant placeholder on error
        setMessages((prev) => {
          const updated = [...prev];
          if (
            updated.length > 0 &&
            updated[updated.length - 1].role === "assistant" &&
            updated[updated.length - 1].content === ""
          ) {
            updated.pop();
          }
          return updated;
        });
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [messages, input, isStreaming, apiPath, system, onError]
  );

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setMessages(initialMessages);
    setInput("");
    setError(null);
    setIsStreaming(false);
  }, [initialMessages]);

  return { messages, input, setInput, sendMessage, isStreaming, error, reset };
}
