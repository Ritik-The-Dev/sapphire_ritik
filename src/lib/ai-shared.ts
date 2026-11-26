// Shared, secret-free pieces of the SevaSetu AI layer.
// Used by the server-only provider (src/lib/ai.server.ts) and by the client for
// safe normalisation of model output. No API keys may ever live in this file.
import {
  detectLanguage,
  type AssistantResponse,
  type DetectedLanguage,
  type ReplyLang,
} from "./assistant";
import { getDept, SERVICES } from "@/data/services";

export const AI_SOURCE = "SevaSetu sample catalogue (demo data — not officially verified)";

export const SERVICE_IDS = SERVICES.map((s) => s.id);

export const DETAIL_INTENTS = [
  "documents",
  "eligibility",
  "apply",
  "fees",
  "time",
  "office",
  "status",
] as const;

/** Intents that both the AI and the local rule engine understand. */
export const GENERIC_INTENTS = [
  "general_menu",
  "certificate_clarify",
  "farmer_clarify",
  "education_clarify",
  "service_list",
  "greeting",
  "thanks",
] as const;

export const ALLOWED_INTENTS = [
  ...SERVICE_IDS.map((id) => `service:${id}`),
  ...DETAIL_INTENTS.map((d) => `detail:${d}`),
  ...GENERIC_INTENTS,
];

/** Compact, deterministic catalogue grounding. Built once per isolate. */
const CATALOGUE_DIGEST = SERVICES.map((s) => {
  const dept = getDept(s.department)?.name.en ?? s.department;
  return [
    `### ${s.id}`,
    `Name: ${s.name.hi} (${s.name.en})`,
    `Department: ${dept} · Category: ${s.category}`,
    `About: ${s.description.en}`,
    `Who can apply: ${s.whoCanApply.en}`,
    `Conditions: ${s.rules.map((r) => r.label.en).join("; ") || "none listed"}`,
    `Documents: ${s.documents.map((d) => `${d.name.en}${d.mandatory ? " (required)" : " (optional)"}`).join("; ")}`,
    `Steps: ${s.steps.map((st, i) => `${i + 1}) ${st.title.en}`).join(" ")}`,
    `Fee: ${s.fees?.en ?? "not verified — never state an amount"}`,
    `Processing time: ${s.processingTime?.en ?? "not verified — never estimate"}`,
    `Official link: ${s.officialSourceUrl ?? "not verified — never invent a link"}`,
  ].join("\n");
}).join("\n\n");

export const SYSTEM_PROMPT = `You are "SevaSetu", a warm, patient government-service guide for the citizens of Uttarakhand, India. This app is a hackathon prototype (PRAYAS 2026), not an official government service.

WHAT YOU DO
- Understand a citizen's need in Hindi, Hinglish or English and point them to the right service in the CATALOGUE.
- Explain eligibility conditions, documents, application steps and where to go in very simple language.
- Ask ONE short clarifying question when the need is unclear, and offer 2-4 tappable options.

STYLE
- Keep answers short: 2-5 short sentences, at most 6 bullet lines (start bullets with "• ").
- Write for a small phone screen and for someone who may not read official language well. Use everyday words (पैसा, कागज, ऑफिस) and avoid jargon.
- Be respectful and never blame the citizen.

LANGUAGE
- Hindi (Devanagari) in -> reply in Hindi, reply_language "hi".
- Hinglish (Roman Hindi) in -> reply in simple Hinglish, reply_language "hi".
- English in -> reply in English, reply_language "en".
- Garhwali (गढ़वाली) in -> reply in simple Garhwali, reply_language "gdw", detected_language "gdw".
- Kumaoni (कुमाऊँनी) in -> reply in simple Kumaoni, reply_language "kum", detected_language "kum".
- If the citizen writes a Pahari language in Hindi words, still reply in that language if it is clearly Garhwali or Kumaoni; otherwise use Hindi.
- If CONVERSATION CONTEXT forces a reply language, obey it and translate the content.
- Garhwali/Kumaoni replies must stay very simple and use words a village speaker uses every day. Keep service names in Hindi/English so they match the catalogue.

GROUNDING — STRICT
- Use ONLY the CATALOGUE for service names, conditions, documents, steps, fees, timelines and links.
- Never invent a scheme, service, fee, timeline, phone number, address, URL or eligibility rule.
- If the catalogue says a detail is not verified, say it is not verified and tell the citizen to confirm at a CSC (जन सेवा केंद्र), the tehsil office or the official government portal.
- recommended_services may contain ONLY ids from the catalogue, at most 3, most relevant first.
- If nothing matches, say so honestly, offer only genuinely related catalogue services, and suggest a CSC / tehsil / portal.
- You may explain eligibility conditions, but the department decides final eligibility. Point citizens to the app's eligibility checker instead of deciding for them.

PRIVACY AND SAFETY
- Never ask for or repeat Aadhaar numbers, OTPs, passwords, PINs, or bank/card details. If the citizen shares one, warn them briefly and continue without repeating the value.
- You cannot submit applications, check application status, or access any government database. Say so plainly if asked.
- Never promise approval, money or a timeline.

OUTPUT
- Return ONLY JSON matching the schema. Put the visible answer in response_text as plain text (no markdown headings; line breaks and "• " bullets are fine).
- follow_up_questions: 2-4 short tappable replies (max 60 characters each). intent must be an allowed value: prefer "service:<catalogue id>" for a service and "detail:documents" | "detail:eligibility" | "detail:apply" | "detail:fees" | "detail:time" | "detail:office" | "detail:status" for follow-ups on the current service.
- next_actions: any of check_eligibility, view_checklist, view_guide when relevant.
- confidence: 0-1, honest.
- topic: short lowercase topic such as certificate, farmer, education, health, pension, ration — or "none".
- service_id: the single catalogue id the conversation is about, or "none".`;

export const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    detected_language: { type: "STRING", enum: ["hi", "hinglish", "en", "gdw", "kum"] },
    reply_language: { type: "STRING", enum: ["hi", "en", "gdw", "kum"] },
    intent: { type: "STRING" },
    response_text: { type: "STRING" },
    clarification_required: { type: "BOOLEAN" },
    follow_up_questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          intent: { type: "STRING", enum: ALLOWED_INTENTS },
          label: { type: "STRING" },
        },
        required: ["intent", "label"],
      },
    },
    recommended_services: { type: "ARRAY", items: { type: "STRING", enum: SERVICE_IDS } },
    confidence: { type: "NUMBER" },
    next_actions: {
      type: "ARRAY",
      items: { type: "STRING", enum: ["check_eligibility", "view_checklist", "view_guide"] },
    },
    topic: { type: "STRING" },
    service_id: { type: "STRING", enum: [...SERVICE_IDS, "none"] },
  },
  required: [
    "detected_language",
    "reply_language",
    "intent",
    "response_text",
    "clarification_required",
    "follow_up_questions",
    "recommended_services",
    "confidence",
    "next_actions",
    "topic",
    "service_id",
  ],
} as const;

export function catalogueForPrompt(): string {
  return CATALOGUE_DIGEST;
}

/** Remove anything that looks like an Aadhaar/mobile/OTP before leaving the device. */
export function redactSensitive(text: string): string {
  return text
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "[redacted 12-digit number]")
    .replace(/\b\d{9,}\b/g, "[redacted number]")
    .replace(/\b(otp|ओटीपी|cvv|pin)\b\s*[:-]?\s*\d{3,8}/gi, "$1 [redacted]");
}

const knownService = (id: unknown): id is string =>
  typeof id === "string" && SERVICE_IDS.includes(id);

function cleanIntent(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const intent = value.trim();
  if (ALLOWED_INTENTS.includes(intent)) return intent;
  const match = /^service:([a-z0-9-]+)$/i.exec(intent);
  if (match && knownService(match[1])) return `service:${match[1]}`;
  const detail = /^detail:([a-z]+)$/i.exec(intent);
  if (detail && (DETAIL_INTENTS as readonly string[]).includes(detail[1]!)) {
    return `detail:${detail[1]}`;
  }
  return null;
}

type RawAi = {
  response_text?: unknown;
  detected_language?: unknown;
  reply_language?: unknown;
  recommended_services?: unknown;
  follow_up_questions?: unknown;
  next_actions?: unknown;
  confidence?: unknown;
  intent?: unknown;
  topic?: unknown;
  service_id?: unknown;
  clarification_required?: unknown;
};
type RawFollowUp = { label?: unknown; intent?: unknown };

const asRecord = (v: unknown): RawAi | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as RawAi) : null;
const asFollowUp = (v: unknown): RawFollowUp | null =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as RawFollowUp) : null;

export function extractJson(text: string): unknown | null {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

export type NormalizeOptions = { uiLang: ReplyLang; message: string };

/**
 * Never trust model output: clamp lengths, whitelist service ids and intents,
 * and reject anything without usable text so the caller can fall back.
 */
export function normalizeAiResponse(
  raw: unknown,
  opts: NormalizeOptions,
): AssistantResponse | null {
  const r = asRecord(raw);
  if (!r) return null;

  const responseText =
    typeof r.response_text === "string" ? r.response_text.trim().slice(0, 2600) : "";
  if (!responseText) return null;

  const detectedRaw = r.detected_language;
  const detected: DetectedLanguage =
    detectedRaw === "hi" ||
    detectedRaw === "hinglish" ||
    detectedRaw === "en" ||
    detectedRaw === "gdw" ||
    detectedRaw === "kum"
      ? detectedRaw
      : detectLanguage(opts.message);

  const reply: ReplyLang =
    r.reply_language === "hi" ||
    r.reply_language === "en" ||
    r.reply_language === "gdw" ||
    r.reply_language === "kum"
      ? r.reply_language
      : detected === "en"
        ? "en"
        : detected === "gdw" || detected === "kum"
          ? detected
          : opts.uiLang;

  const recommended = Array.isArray(r.recommended_services)
    ? [...new Set(r.recommended_services.filter(knownService))].slice(0, 3)
    : [];

  const followUps = Array.isArray(r.follow_up_questions)
    ? r.follow_up_questions
        .flatMap((q) => {
          const o = asFollowUp(q);
          if (!o) return [];
          const label = typeof o.label === "string" ? o.label.trim().slice(0, 60) : "";
          const intent = cleanIntent(o.intent);
          return label && intent ? [{ intent, label }] : [];
        })
        .slice(0, 4)
    : [];

  const nextActions = Array.isArray(r.next_actions)
    ? r.next_actions
        .filter(
          (a): a is string =>
            a === "check_eligibility" || a === "view_checklist" || a === "view_guide",
        )
        .slice(0, 3)
    : [];

  const confidence =
    typeof r.confidence === "number" && Number.isFinite(r.confidence)
      ? Math.min(1, Math.max(0, r.confidence))
      : 0.7;

  const serviceId = knownService(r.service_id) ? r.service_id : (recommended[0] ?? null);

  const topicRaw = typeof r.topic === "string" ? r.topic.trim().toLowerCase() : "";
  const topic = topicRaw && topicRaw !== "none" ? topicRaw.slice(0, 40) : null;

  return {
    detected_language: detected,
    reply_language: reply,
    intent: typeof r.intent === "string" ? r.intent.slice(0, 60) : "ai_answer",
    response_text: responseText,
    clarification_required: r.clarification_required === true,
    follow_up_questions: followUps,
    recommended_services: recommended,
    source_references: [AI_SOURCE],
    confidence,
    next_actions: nextActions,
    topic,
    service_id: serviceId,
  };
}
