// SERVER ONLY. Talks to Google Gemini (directly, or through the Lovable AI
// gateway when LOVABLE_API_KEY is present). Never import this from a component.
import type { AssistantResponse, ReplyLang } from "./assistant";
import {
  SYSTEM_PROMPT,
  RESPONSE_SCHEMA,
  catalogueForPrompt,
  extractJson,
  normalizeAiResponse,
  redactSensitive,
} from "./ai-shared";

export type AiEngine = "gemini" | "lovable";

export type AiStatus = {
  ai: boolean;
  engine: AiEngine | null;
  model: string | null;
};

type Provider = { engine: AiEngine; model: string; apiKey: string };

type HistoryTurn = { role: "user" | "assistant"; text: string };

export type AiCallInput = {
  message: string;
  history: HistoryTurn[];
  topic: string | null;
  serviceId: string | null;
  uiLang: ReplyLang;
  replyLang: "auto" | ReplyLang;
};

export type AiCallResult =
  | { ok: true; data: AssistantResponse; engine: AiEngine; model: string }
  | { ok: false; reason: "not_configured" | "rate_limited" | "sensitive" | "error" };

const env = () => (typeof process !== "undefined" && process.env ? process.env : {});

function provider(): Provider | null {
  const e = env();
  const lovableKey = e["LOVABLE_API_KEY"]?.trim();
  if (lovableKey) {
    return {
      engine: "lovable",
      model: e["LOVABLE_AI_MODEL"]?.trim() || "google/gemini-2.5-flash",
      apiKey: lovableKey,
    };
  }
  const geminiKey = (
    e["GEMINI_API_KEY"] ||
    e["GOOGLE_API_KEY"] ||
    e["GOOGLE_GENERATIVE_AI_API_KEY"] ||
    ""
  ).trim();
  if (geminiKey) {
    return {
      engine: "gemini",
      model: e["GEMINI_MODEL"]?.trim() || "gemini-2.5-flash",
      apiKey: geminiKey,
    };
  }
  return null;
}

export function getAiStatus(): AiStatus {
  const p = provider();
  return p
    ? { ai: true, engine: p.engine, model: p.model }
    : { ai: false, engine: null, model: null };
}

// Small in-memory guard so a shared demo key cannot be hammered.
const recentCalls: number[] = [];
function allowCall(limit = 40, windowMs = 60_000): boolean {
  const now = Date.now();
  while (recentCalls.length && now - recentCalls[0]! > windowMs) recentCalls.shift();
  if (recentCalls.length >= limit) return false;
  recentCalls.push(now);
  return true;
}

const SENSITIVE =
  /\b\d{4}\s?\d{4}\s?\d{4}\b|\botp\b|ओटीपी|password|पासवर्ड|\bcvv\b|\bpin\b|\bpassword\b/i;

function systemFor(input: AiCallInput, p: Provider): string {
  const names: Record<string, string> = {
    hi: "Hindi",
    en: "English",
    gdw: "Garhwali (गढ़वाली)",
    kum: "Kumaoni (कुमाऊँनी)",
  };
  const context = [
    `UI language: ${names[input.uiLang] ?? "Hindi"}`,
    `Reply language: ${
      input.replyLang === "auto"
        ? "match the citizen's language"
        : (names[input.replyLang] ?? "Hindi")
    }`,
    input.topic ? `Current topic: ${input.topic}` : "",
    input.serviceId ? `Current service in focus: ${input.serviceId}` : "",
    `Answering engine: Google ${p.model}`,
  ]
    .filter(Boolean)
    .join("\n");

  return `${SYSTEM_PROMPT}\n\nCONVERSATION CONTEXT\n${context}\n\nCATALOGUE (the only services you may recommend)\n${catalogueForPrompt()}`;
}

function timeoutSignal(ms: number): AbortSignal | undefined {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    try {
      return AbortSignal.timeout(ms);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

async function callGemini(
  p: Provider,
  system: string,
  contents: { role: "user" | "model"; parts: { text: string }[] }[],
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    p.model,
  )}:generateContent`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.4,
    topP: 0.9,
    maxOutputTokens: 1400,
    responseMimeType: "application/json",
    responseSchema: RESPONSE_SCHEMA,
  };
  if (p.model.includes("2.5")) generationConfig["thinkingConfig"] = { thinkingBudget: 0 };

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": p.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig,
    }),
    signal: timeoutSignal(30_000) ?? null,
  });

  if (!res.ok) {
    const body = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`gemini ${res.status}: ${body}`);
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = (json.candidates?.[0]?.content?.parts ?? [])
    .map((part) => part?.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("gemini returned no text");
  return text;
}

async function callGateway(
  p: Provider,
  system: string,
  history: { role: "user" | "assistant"; text: string }[],
  message: string,
): Promise<string> {
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${p.apiKey}` },
    body: JSON.stringify({
      model: p.model,
      temperature: 0.4,
      max_tokens: 1400,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        ...history.map((h) => ({ role: h.role, content: h.text })),
        { role: "user", content: message },
      ],
    }),
    signal: timeoutSignal(30_000) ?? null,
  });

  if (!res.ok) {
    const body = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`gateway ${res.status}: ${body}`);
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = json.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("gateway returned no text");
  return text;
}

export async function askAi(input: AiCallInput): Promise<AiCallResult> {
  const p = provider();
  if (!p) return { ok: false, reason: "not_configured" };

  const message = input.message.trim().slice(0, 1500);
  if (!message) return { ok: false, reason: "error" };
  if (SENSITIVE.test(message)) return { ok: false, reason: "sensitive" };
  if (!allowCall()) return { ok: false, reason: "rate_limited" };

  const history = input.history
    .filter((h) => h.text.trim())
    .slice(-8)
    .map((h) => ({ role: h.role, text: redactSensitive(h.text).slice(0, 900) }));

  const safeMessage = redactSensitive(message);
  const system = systemFor(input, p);

  try {
    const rawText =
      p.engine === "gemini"
        ? await callGemini(p, system, [
            ...history.map((h) => ({
              role: h.role === "user" ? ("user" as const) : ("model" as const),
              parts: [{ text: h.text }],
            })),
            { role: "user" as const, parts: [{ text: safeMessage }] },
          ])
        : await callGateway(p, system, history, safeMessage);

    const data = normalizeAiResponse(extractJson(rawText), {
      uiLang: input.uiLang,
      message: safeMessage,
    });
    if (!data) return { ok: false, reason: "error" };

    return { ok: true, data, engine: p.engine, model: p.model };
  } catch (error) {
    console.error("[sevasetu-ai]", error instanceof Error ? error.message : "unknown error");
    return { ok: false, reason: "error" };
  }
}
