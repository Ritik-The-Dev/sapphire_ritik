import { FlaskConical, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { loadAiStatus } from "@/lib/ai-client";
import { usePrefs } from "@/lib/prefs";
import { cn } from "@/lib/utils";

export function DemoBadge({ className }: { className?: string }) {
  const { t } = usePrefs();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-saffron/60 bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground",
        className,
      )}
    >
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> {t("नमूना डेटा", "SAMPLE DATA")}
    </span>
  );
}

export function VerificationBadge({ status }: { status: "verified" | "demo" }) {
  const { t } = usePrefs();
  if (status === "verified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
        <ShieldCheck className="h-3.5 w-3.5" /> {t("सत्यापित", "Verified")}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-saffron/60 bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />{" "}
      {t("नमूना जानकारी · असत्यापित", "Sample data · Not verified")}
    </span>
  );
}

export function DemoNotice() {
  const { t } = usePrefs();
  const [ai, setAi] = useState(false);
  useEffect(() => {
    let alive = true;
    loadAiStatus().then((s) => {
      if (alive) setAi(s.ai);
    });
    return () => {
      alive = false;
    };
  }, []);
  return (
    <div role="note" className="no-print border-b bg-muted/70 text-muted-foreground">
      <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-1.5 px-4 py-1 text-center text-[11px] sm:text-xs">
        <strong className="text-foreground">{t("प्रोटोटाइप:", "Prototype:")}</strong>
        {ai
          ? t(
              "सेवा जानकारी नमूना डेटा है, सरकारी रूप से सत्यापित नहीं। जवाब Google Gemini AI से बनते हैं। आधिकारिक पुष्टि विभाग से करें।",
              "Service information is sample data, not officially verified. Answers are generated with Google Gemini AI. Confirm details with the department.",
            )
          : t(
              "सेवा जानकारी नमूना डेटा है, सरकारी रूप से सत्यापित नहीं। जवाब ऑफ़लाइन नियम-इंजन से बनते हैं। आधिकारिक पुष्टि विभाग से करें।",
              "Service information is sample data, not officially verified. Answers come from the offline rules engine. Confirm details with the department.",
            )}
      </p>
    </div>
  );
}
