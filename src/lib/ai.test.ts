import { describe, expect, it } from "vitest";
import { extractJson, normalizeAiResponse, redactSensitive } from "./ai-shared";

const ok = {
  detected_language: "hi",
  reply_language: "hi",
  intent: "find_service",
  response_text: "आय प्रमाण पत्र के लिए ये दस्तावेज चाहिए।",
  clarification_required: false,
  follow_up_questions: [
    { intent: "detail:documents", label: "कौन से दस्तावेज?" },
    { intent: "made_up_intent", label: "अमान्य" },
  ],
  recommended_services: ["income-certificate", "not-a-real-service"],
  confidence: 1.7,
  next_actions: ["check_eligibility", "delete_everything"],
  topic: "certificate",
  service_id: "not-a-real-service",
};

describe("normalizeAiResponse", () => {
  it("keeps only catalogue services, allowed intents and clamped values", () => {
    const r = normalizeAiResponse(ok, { uiLang: "hi", message: "मुझे आय प्रमाण पत्र चाहिए" });
    expect(r).not.toBeNull();
    expect(r!.recommended_services).toEqual(["income-certificate"]);
    expect(r!.service_id).toBe("income-certificate");
    expect(r!.follow_up_questions).toEqual([
      { intent: "detail:documents", label: "कौन से दस्तावेज?" },
    ]);
    expect(r!.next_actions).toEqual(["check_eligibility"]);
    expect(r!.confidence).toBe(1);
    expect(r!.reply_language).toBe("hi");
  });

  it("rejects output without usable text", () => {
    expect(
      normalizeAiResponse({ response_text: "   " }, { uiLang: "hi", message: "hi" }),
    ).toBeNull();
    expect(normalizeAiResponse("not json", { uiLang: "hi", message: "hi" })).toBeNull();
  });

  it("falls back to a catalogue id from the recommendations when service_id is invalid", () => {
    const r = normalizeAiResponse(
      { ...ok, service_id: "none", recommended_services: ["pm-kisan"] },
      { uiLang: "en", message: "pm kisan" },
    );
    expect(r!.service_id).toBe("pm-kisan");
    expect(r!.follow_up_questions).toHaveLength(1);
  });

  it("defaults the reply language to English for English messages", () => {
    const r = normalizeAiResponse(
      { ...ok, reply_language: "xx", detected_language: "xx" },
      { uiLang: "hi", message: "I need an income certificate" },
    );
    expect(r!.detected_language).toBe("en");
    expect(r!.reply_language).toBe("en");
  });
});

describe("extractJson", () => {
  it("parses fenced and prefixed JSON", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Here you go: {"a":2} thanks')).toEqual({ a: 2 });
    expect(extractJson("no json here")).toBeNull();
  });
});

describe("redactSensitive", () => {
  it("removes Aadhaar-like numbers and OTPs before sending text to a model", () => {
    const out = redactSensitive("mera aadhaar 1234 5678 9012 hai aur OTP: 483920");
    expect(out).not.toContain("1234");
    expect(out).not.toContain("483920");
    expect(out).toContain("redacted");
  });
});
