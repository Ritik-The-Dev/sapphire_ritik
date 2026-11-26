// Server functions for the AI assistant. The API key never reaches the browser:
// the client posts the conversation here and this handler calls Gemini.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { AssistantResponse } from "./assistant";
import { askAi, getAiStatus, type AiStatus } from "./ai.server";

const askSchema = z.object({
  message: z.string().trim().min(1).max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(1500),
      }),
    )
    .max(12)
    .default([]),
  topic: z.string().max(40).nullable().default(null),
  serviceId: z.string().max(60).nullable().default(null),
  uiLang: z.enum(["hi", "en", "gdw", "kum"]).default("hi"),
  replyLang: z.enum(["auto", "hi", "en", "gdw", "kum"]).default("auto"),
});

export type AskAssistantInput = z.infer<typeof askSchema>;

export type AskAssistantResult =
  | { ok: true; data: AssistantResponse; engine: "gemini" | "lovable"; model: string }
  | {
      ok: false;
      reason: "not_configured" | "rate_limited" | "sensitive" | "error";
    };

export const askAssistant = createServerFn({ method: "POST" })
  .validator((input: unknown) => askSchema.parse(input))
  .handler(async ({ data }): Promise<AskAssistantResult> => {
    return askAi(data);
  });

export const fetchAiStatus = createServerFn({ method: "GET" }).handler((): AiStatus =>
  getAiStatus(),
);
