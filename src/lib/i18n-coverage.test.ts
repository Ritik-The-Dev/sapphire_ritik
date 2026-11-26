// Guards that Garhwali and Kumaoni cover the whole interface, not just labels.
//
// 1. Every displayed catalogue field (description, purpose, questions, documents,
//    steps, FAQ answers) must have a translation.
// 2. Every string passed through `t("हिन्दी", "English")` in a component or route
//    must have a translation, so nothing silently falls back to Hindi.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES, DEPARTMENTS, SERVICES } from "@/data/services";
import type { Bi } from "@/data/services";
import { hasExtra } from "./localize";

const DEVA = /[\u0900-\u097F]/;

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx)$/.test(entry.name)) acc.push(p);
  }
  return acc;
}

const uiFiles = walk("src").filter(
  (f) =>
    !/\.test\.tsx?$/.test(f) &&
    !f.includes(`${path.sep}i18n${path.sep}`) &&
    !f.endsWith("localize.ts") &&
    !f.endsWith("assistant.ts") &&
    !f.endsWith("services.ts"),
);

describe("Garhwali/Kumaoni coverage", () => {
  it("translates every catalogue field the interface displays", () => {
    const missing: string[] = [];
    const need = (where: string, value: Bi | null | undefined) => {
      if (!value) return;
      if (!hasExtra(value.hi)) missing.push(`${where}: ${value.hi}`);
    };
    for (const s of SERVICES) {
      need(`${s.id}.name`, s.name);
      need(`${s.id}.description`, s.description);
      need(`${s.id}.purpose`, s.purpose);
      need(`${s.id}.whoCanApply`, s.whoCanApply);
      need(`${s.id}.fees`, s.fees);
      need(`${s.id}.processingTime`, s.processingTime);
      s.questions.forEach((q, i) => {
        need(`${s.id}.q${i}`, q.text);
        need(`${s.id}.q${i}.help`, q.help);
        q.options.forEach((o) => need(`${s.id}.q${i}.option`, o.label));
      });
      s.rules.forEach((r) => {
        need(`${s.id}.rule`, r.label);
        need(`${s.id}.rule.verifyNote`, r.verifyNote);
      });
      s.documents.forEach((d) => {
        need(`${s.id}.doc`, d.name);
        need(`${s.id}.doc.desc`, d.description);
      });
      s.steps.forEach((st) => {
        need(`${s.id}.step`, st.title);
        need(`${s.id}.step.desc`, st.description);
      });
      s.faqs.forEach((f) => {
        need(`${s.id}.faq.q`, f.q);
        need(`${s.id}.faq.a`, f.a);
      });
    }
    for (const d of DEPARTMENTS) need(`dept.${d.id}`, d.name);
    for (const c of CATEGORIES) need(`category.${c.id}`, c.label);
    expect(missing).toEqual([]);
  });

  it("translates every string wrapped in t()", () => {
    const missing: string[] = [];
    for (const file of uiFiles) {
      const src = fs.readFileSync(file, "utf8");
      const re = /\b(?:t|tl)\(\s*"((?:[^"\\]|\\.)*)"\s*,\s*[`"']/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(src))) {
        const hi = m[1]!.replace(/\\"/g, '"');
        if (DEVA.test(hi) && !hasExtra(hi)) missing.push(`${file}: ${hi}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("never bypasses the dictionary with a hi/en ternary", () => {
    // .tsx only: src/lib/speech.ts picks the voice locale on purpose.
    const offenders = uiFiles
      .filter((file) => file.endsWith(".tsx"))
      .filter((file) => /lang === "hi" \?/.test(fs.readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("leaves no Hindi text rendered straight into JSX", () => {
    const leaks: string[] = [];
    for (const file of uiFiles) {
      const lines = fs.readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
        const where = `${file.replace(/\\/g, "/")}:${i + 1}`;
        // Text sitting directly between JSX tags, e.g. <p>बड़ा टेक्स्ट</p>
        if (/>[^<>{}]*[\u0900-\u097F][^<>{}]*</.test(line))
          leaks.push(`${where} ${trimmed.slice(0, 60)}`);
        // Raw attribute copy, e.g. aria-label="बड़ा टेक्स्ट"
        const attr = /(?:aria-label|title|placeholder|alt)="([^"]*[\u0900-\u097F][^"]*)"/.exec(
          line,
        );
        if (attr) leaks.push(`${where} ${attr[1]!.slice(0, 60)}`);
      });
    }
    expect(leaks).toEqual([]);
  });
});
