# SevaSetu Uttarakhand

**सरकारी सेवाएं, अब आपकी भाषा में।**
A Hindi-first, voice-enabled citizen service navigator built for **PRAYAS 2026 – ITDA Uttarakhand Hackathon**.

> **Important:** This is a hackathon prototype, not an official government website. All service information is **sample demo data** and is not officially verified. The assistant uses **Google Gemini** (when a key is configured) or an **offline rules engine**, always grounded in the local sample catalogue. SevaSetu never submits applications and never asks for Aadhaar numbers, OTPs, passwords or bank details.

---

## What it does

SevaSetu helps a citizen describe a need in their own words — Hindi, Hinglish or English — and then:

1. Detects the language and the intent.
2. Asks simple clarifying questions when the request is incomplete.
3. Suggests relevant services **only from the local sample catalogue**.
4. Shows a preliminary eligibility check using fixed, deterministic rules.
5. Builds a document-readiness checklist with saved progress.
6. Walks through a step-by-step application guide and remembers completed steps.
7. Points to official channels (CSC, tehsil office, official portal) instead of inventing links.

The experience includes real browser speech recognition and speech synthesis where the
browser supports it (typically Chrome/Edge), with a text fallback everywhere.

---

## Feature tour

| Area                   | What is included                                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Landing page**       | Hero, voice entry point, example requests, popular services, how it works, AI assistance, voice accessibility, citizen groups, trust section, final CTA                                   |
| **AI assistant**       | Gemini-backed multilingual replies (Hindi / Hinglish / English), conversation history, context retention, clarification options, structured service cards, voice input/output, safety warnings, automatic offline fallback |
| **Service discovery**  | Need-based keyword search, category and department filters, sorting, popular/recent services, shareable category URLs, empty state and reset                                               |
| **Service detail**     | Bilingual overview, FAQs, honest fees/timeline handling, official-channel guidance, deep-linkable tabs for eligibility, documents and guide                                               |
| **Eligibility check**  | Service-specific questions, three outcomes (eligible / more information / ineligible), satisfied and missing conditions, verification notes, saved progress, next steps                    |
| **Document checklist** | Mandatory/optional documents, progress percentage, "mark all", clear, print, and device-local persistence                                                                                 |
| **Application guide**  | Seven-step visual guide, per-step completion, progress bar, official-channel warning, print support                                                                                       |
| **Dashboard**          | Saved services, recently viewed services, resumable conversations, document readiness, application-guide progress, saved eligibility results, language/accessibility settings and demo reset |
| **Accessibility**      | Read-aloud (सुनो) buttons on services, checklists, guides and the dashboard; picture icons for documents; voice entry from every page; large text, high contrast, simple language mode, skip link, keyboard focus, ARIA labels/status regions, reduced-motion support and print styles |
| **Languages**          | Hindi, English, Garhwali and Kumaoni UI, plus AI conversation in all four; Hinglish input is understood |
| **Static pages**       | "How it works" pipeline and safety limits; "About & disclaimer" with privacy, limitations and production roadmap                                                                           |

---

## Quick start

Requirements: **Node.js 20+** and npm.

```sh
npm install
npm run dev
```

Open the URL printed by Vite (usually `http://localhost:8080`).

```sh
npm test          # run the test suite
npx tsc --noEmit  # type-check
npm run build     # production build
npm run lint      # ESLint + Prettier
```

---

## AI setup (Gemini)

The assistant works without any key (offline rules engine). For live AI answers, add a
Google AI Studio key to a local `.env` file:

```sh
cp .env.example .env
# then set GEMINI_API_KEY=... in .env
```

- Free key: <https://aistudio.google.com/apikey>
- Default model: `gemini-2.5-flash` (override with `GEMINI_MODEL`).
- The key is read **only on the server** (`src/lib/ai.server.ts`); it is never sent to the browser.
- When the project runs on Lovable Cloud, `LOVABLE_API_KEY` is injected automatically and
  the assistant uses the Lovable AI gateway (`google/gemini-2.5-flash`) instead.
- Never commit `.env`; it is git-ignored.

How the AI stays honest and safe:

- Every request carries the local catalogue digest; the model may only recommend catalogue IDs,
  and the server drops anything else before it reaches the UI.
- Response JSON is validated field by field (whitelisted service IDs, whitelisted intents,
  clamped confidence, length limits). Invalid output is discarded and the offline engine answers.
- Messages that look like they contain an Aadhaar number, OTP, password or PIN are **never sent**
  to the model; the safety warning is produced locally.
- The server keeps a small in-memory rate limit and a 30-second timeout per request.
- Eligibility is still decided by the deterministic rule engine, never by the model.

If AI is unavailable, slow, rate-limited, or returns invalid output, the chat silently falls
back to the rules engine and the reply is labelled "offline rules".

---

## Languages and accessibility

**Four UI languages.** Hindi (`hi`), English (`en`), Garhwali (`gdw`) and Kumaoni (`kum`).
The switcher is in the header (four buttons) and in the accessibility panel, which always
works on small phones.

- Translating is keyed by the Hindi source string. UI copy lives in `src/lib/localize.ts`;
  catalogue content in `src/lib/i18n/catalogue.ts`; page copy in `src/lib/i18n/pages.ts`;
  service/dashboard/assistant screens in `src/lib/i18n/views.ts`; offline assistant replies in
  `src/lib/i18n/assistant.ts`.
- **The whole site is translated, not just menus.** Service descriptions, purpose, who-can-apply,
  eligibility questions and help text, every document name and its explanation, every application
  step, every FAQ question and answer, fees, eligibility results, dashboard summaries, the sample
  chat panel on the landings page and the offline assistant replies all appear in Garhwali and
  Kumaoni. Sentences with a variable (a service name, a count, a percentage) keep a `{name}`-style
  placeholder that is translated first and filled at render time, so word order stays natural.
- `src/lib/i18n-coverage.test.ts` fails the build if a catalogue field, a `t("हिन्दी", …)` string or
  a piece of Hindi rendered straight into JSX is left without a Garhwali/Kumaoni translation.
- **Native-speaker review is still pending.** The UI says so in the language panel; these are
  short, everyday phrases written for low-literacy readers, not an official translation.
- Speech recognition and speech synthesis are only available for Hindi/English in browsers, so
  voice input/output in Garhwali/Kumaoni runs through the Hindi voice. The UI states this.

**Designed for citizens who cannot read comfortably**

- Every answer, checklist, guide and dashboard next step has a large **सुनो / Listen** button.
- Documents carry pictograms (🆔 identity, 🏠 address, 💰 income, 📷 photo, 🏦 bank, 🎓 marksheet)
  so they can be recognised without reading.
- A microphone button is available in the header on phones, and the home page mic opens the
  assistant in listening mode.
- Large text, high contrast, simple language mode, clear focus rings, skip link and ARIA status
  regions; progress percentages are announced politely.

---

## What is "demo mode"?

The thin banner at the top of every page (and the **नमूना डेटा / Sample data** badge) is a
disclosure, **not an AI switch**.

- Adding `GEMINI_API_KEY` does **not** remove it. The banner only changes its wording: with a key
  it says answers are generated with Google Gemini, without one it says the offline rules engine
  is answering.
- It stays because the service catalogue is sample data: fees, timelines and official links are
  not verified, and the app must not imply it is an official government service.
- To remove it for a real deployment: verify every service against an official source, set
  `verificationStatus: "verified"`, add the verified fees/timelines/links, then delete
  `<DemoNotice />` from `src/routes/__root.tsx` and replace the badge in `src/components/seva/DemoBadge.tsx`.

---

## 60-second demo script

1. Open the home page and tap the mic (or type **“मुझे एक सर्टिफिकेट चाहिए।”**).
2. The assistant asks which certificate; choose **आय प्रमाण पत्र**.
3. Open the suggested service card.
4. Go to **पात्रता** and answer the two questions — the result is saved on this device.
5. Open **दस्तावेज** and tick the documents you have.
6. Open **आवेदन गाइड** and mark steps complete.
7. Open **डैशबोर्ड** to see the saved service, eligibility result, checklist and guide progress.
8. Switch to **EN** in the header to show the bilingual UI, or use the accessibility menu.

The dashboard also has **“इस डिवाइस का डेमो डेटा साफ़ करें”** so the demo can be reset before a presentation.

---

## Honest demo rules

These rules are implemented in code and enforced by tests:

- Fees, processing times, official links and `lastVerifiedAt` are **`null`** for every sample service.
- The UI labels sample data as **नमूना जानकारी / Sample data** and the global banner states this is a demo.
- If no verified official link exists, the UI shows **CSC / tehsil / official portal guidance** and says no link is shown.
- The assistant only recommends IDs present in `src/data/services.ts`; it never invents a scheme or service.
- Eligibility is decided by the deterministic rule engine in `src/lib/eligibility.ts` — never by the assistant.
- A preliminary eligibility result is clearly separated from official approval.
- The assistant refuses to accept OTPs, Aadhaar numbers, passwords and bank credentials, and warns the citizen.
- No claim is made that an application was submitted or that a government database was accessed.

---

## Architecture

```
src/
  routes/                 TanStack Router pages
    index.tsx             Landing page
    assistant.tsx         Voice/text AI assistant
    services.tsx          Search + filters + recently viewed
    services.$id.tsx      Overview / eligibility / checklist / guide tabs
    dashboard.tsx         Saved data and progress
    how-it-works.tsx      Pipeline, voice mechanics and safety limits
    about.tsx             Disclaimer, privacy, limitations and roadmap
  data/services.ts        Sample catalogue, eligibility questions, documents, steps, FAQs
  lib/assistant.ts        Deterministic offline assistant engine (fallback)
  lib/ai-shared.ts        Prompt, catalogue grounding, response schema, output validation
  lib/ai.server.ts        Server-only Gemini / Lovable gateway client
  lib/ai.functions.ts     Server functions: askAssistant, fetchAiStatus
  lib/ai-client.ts        Cached AI status for the UI
  lib/eligibility.ts      Rule-based eligibility evaluation
  lib/speech.ts           Web Speech API wrappers
  lib/storage.ts          Device-local storage helpers
  lib/prefs.tsx           Language, text size, contrast, simple-language preferences
  components/seva/        Header, footer, cards, voice hook, accessibility controls
  components/ui/          shadcn/ui primitives
  styles.css              Tailwind theme, high contrast, reduced motion, print styles
```

### Assistant pipeline

```
message
  → sensitive-content check (never sent to AI)
  → Gemini call with the catalogue digest + conversation context
  → JSON schema validation (service IDs, intents, lengths, confidence)
  → structured response {language, intent, services, source, confidence, actions}
  → fallback to the deterministic engine on any failure
```

Eligibility stays deterministic and separate from the model.

### Persistence

All demo data is stored in the browser under `sevasetu.*` keys:

| Key                        | Contents                                        |
| -------------------------- | ----------------------------------------------- |
| `sevasetu.conversations`   | Conversations and assistant responses           |
| `sevasetu.saved`           | Saved service IDs                               |
| `sevasetu.recent`          | Recently viewed service IDs                     |
| `sevasetu.checklist.<id>`  | Available document IDs for a service            |
| `sevasetu.guide.<id>`      | Completed guide-step indices                    |
| `sevasetu.eligibility.<id>`| Answers from the eligibility check              |
| `sevasetu.prefs`           | Language and accessibility preferences          |

No account is required. Chat messages are sent to the AI provider only to generate an answer;
the stored history stays on the device.

---

## Voice support

- **Input:** `SpeechRecognition` / `webkitSpeechRecognition`, preferring `hi-IN`, with `en-IN` when the reply language is English.
- The recognised sentence is placed in the input so the citizen can **edit it before sending**.
- **Output:** `speechSynthesis` with Hindi/English voice selection, plus pause, resume and stop controls.
- Unsupported browsers still get a fully usable text experience; the UI explains the limitation.
- The page respects `prefers-reduced-motion`.

---

## Testing

```sh
npm test
```

Coverage includes:

- Catalogue integrity: unique IDs, bilingual content, coherent eligibility rules, required documents, five+ guide steps.
- Honesty checks: no demo service claims verified fees, timelines or official links.
- Search across Hindi, Hinglish and English, including ranking and no-match behaviour.
- Assistant language detection, reply language, context retention, forced follow-up intents, education/farmer paths and safety refusals.
- AI output validation: unknown service IDs and intents are dropped, confidence is clamped, empty output is rejected, sensitive numbers are redacted before leaving the device.
- All three eligibility outcomes and checklist readiness percentages.
- Route matching for the home page.

`npx tsc --noEmit` and `npm run build` are expected to pass alongside the tests.

---

## Production roadmap

1. **Verified data**
   - Replace the sample catalogue with a reviewed dataset.
   - Record source URL, verification date and reviewer for every service.
   - Keep fees/timelines/official links hidden until verified.
2. **Backend and accounts**
   - PostgreSQL tables for departments, services, eligibility questions/rules, documents, conversations, saved services and checklists.
   - Row Level Security so users can only access their own data.
   - Rate limiting and per-user quotas for AI calls.
3. **AI hardening**
   - Retrieval over verified data instead of a prompt digest, moderation, evaluation sets and a strict “no invented schemes/links” policy.
   - Keep eligibility deterministic and separate from the model.
4. **More languages**
   - Add Garhwali and Kumaoni only after community review and quality validation.
5. **Field validation**
   - Test with CSC operators, ASHA/Anganwadi workers, senior citizens and low-literacy users.
6. **Accessibility audit**
   - Run Lighthouse/axe checks, keyboard-only walkthroughs and screen-reader testing before any public pilot.

---

## Known limitations

- Service data is sample data and may be incomplete or out of date.
- No government API and no application submission; eligibility results are preliminary only.
- Live answers need `GEMINI_API_KEY`; without it the offline rules engine answers.
- Local browser storage means data is per-device; clearing browser data removes it.
- Speech recognition and synthesis depend on browser support, permissions and installed voices.
- The dashboard reset is intentionally destructive for demo purposes.
- Garhwali and Kumaoni are written in plain everyday wording by the project, not by an official
  translator or the state government; a native speaker should still review them before a public pilot.
  Official scheme names, form numbers and legal terms are deliberately kept as-is.

---

## Credits

Built as a prototype for **PRAYAS 2026 – ITDA Uttarakhand Hackathon**.
Interface: React, TypeScript, Vite, TanStack Router/Start, Tailwind CSS and shadcn/ui.
AI: Google Gemini (server-side). Initially scaffolded with [Lovable](https://lovable.dev).
