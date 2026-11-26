import { describe, expect, it } from "vitest";
import { attachTranslations, pickBi, translateExtra } from "./localize";
import { SERVICES } from "@/data/services";

describe("Garhwali and Kumaoni layer", () => {
  it("translates reviewed strings and falls back to Hindi for anything else", () => {
    expect(translateExtra("सेवाएं देखें", "gdw")).toBe("सेवा द्याखो");
    expect(translateExtra("सेवाएं देखें", "kum")).toBe("सेवा देखो");
    expect(translateExtra("कोई अनजाना वाक्य", "gdw")).toBe("कोई अनजाना वाक्य");
  });

  it("reads bilingual values in all four languages", () => {
    const doc = { hi: "पहचान प्रमाण", en: "Identity proof" };
    expect(pickBi(doc, "hi")).toBe("पहचान प्रमाण");
    expect(pickBi(doc, "en")).toBe("Identity proof");
    expect(pickBi(doc, "gdw")).toBe("पहचान कागज");
    expect(pickBi(doc, "kum")).toBe("पहचान कागज");
    expect(pickBi({ hi: "नई बात", en: "New" }, "gdw")).toBe("नई बात");
  });

  it("attaches Pahari strings to catalogue objects without changing Hindi or English", () => {
    const node = { name: { hi: "पहचान प्रमाण", en: "Identity proof" } };
    attachTranslations(node);
    expect(node.name).toMatchObject({ hi: "पहचान प्रमाण", en: "Identity proof" });
    expect(pickBi(node.name, "gdw")).toBe("पहचान कागज");
  });

  it("keeps every catalogue service usable in all four languages", () => {
    for (const service of SERVICES) {
      for (const lang of ["hi", "en", "gdw", "kum"] as const) {
        expect(pickBi(service.name, lang).length).toBeGreaterThan(2);
      }
      expect(pickBi(service.documents[0]!.name, "kum").length).toBeGreaterThan(1);
    }
  });
});
