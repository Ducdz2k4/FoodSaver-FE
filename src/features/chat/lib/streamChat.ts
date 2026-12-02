/**
 * Stream helper for FoodSaver SSE Chat endpoint
 */

import type { AgentStep } from "../types";

export interface StreamChatOptions {
  message: string;
  sessionId: string;
  clientTurnId?: string;
  action?: Record<string, any>;
  location?: { lat?: number; lng?: number; address?: string; source?: string; areaKey?: string };
  token?: string | null;
  signal?: AbortSignal;
  onStatus?: (step: AgentStep) => void;
  onToken: (token: string) => void;
  onDone: (payload: { richCards?: any; quickSuggestions?: string[]; turnId?: string; finishReason?: string }) => void;
  onError?: (err: any) => void;
}

export async function streamChatMessage({
  message,
  sessionId,
  clientTurnId,
  action,
  location,
  token,
  signal,
  onStatus,
  onToken,
  onDone,
  onError,
}: StreamChatOptions): Promise<void> {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const authToken = token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${apiBase}/api/v1/chat/stream`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      message,
      sessionId,
      ...(clientTurnId ? { clientTurnId } : {}),
      ...(action ? { action } : {}),
      ...(location ? { location } : {}),
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`SSE stream failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let receivedDone = false;

  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const jsonStr = trimmed.slice(5).trim();
    if (!jsonStr) return;

    const parsed = JSON.parse(jsonStr);
    if (parsed.type === "status" && parsed.step && onStatus) {
      onStatus(parsed.step);
    } else if (parsed.type === "token" && typeof parsed.content === "string") {
      onToken(parsed.content);
    } else if (parsed.type === "done") {
      receivedDone = true;
      onDone({
        richCards: parsed.richCards,
        quickSuggestions: parsed.quickSuggestions || [],
        turnId: parsed.turnId,
        finishReason: parsed.finishReason,
      });
    } else if (parsed.type === "error") {
      throw new Error(parsed.error || "SSE stream error");
    }
  };

  try {
    let doneReading = false;
    while (!doneReading) {
      const { value, done } = await reader.read();
      doneReading = done;

      if (value) {
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          try {
            processLine(line);
          } catch (e: any) {
            if (e?.message && !String(e.message).includes("JSON")) {
              throw e;
            }
          }
        }
      }
    }

    // Flush remaining decoder bytes and trailing buffer on EOF
    buffer += decoder.decode();
    if (buffer.trim()) {
      for (const line of buffer.split("\n")) {
        try {
          processLine(line);
        } catch (e: any) {
          if (e?.message && !String(e.message).includes("JSON")) {
            throw e;
          }
        }
      }
    }

    if (!receivedDone && !signal?.aborted) {
      throw new Error("SSE stream ended unexpectedly before completion event (EOF)");
    }
  } catch (err: any) {
    if (err.name === "AbortError" || signal?.aborted) {
      // Intentionally aborted by user
      return;
    }
    if (onError) {
      onError(err);
    } else {
      throw err;
    }
  }
}
