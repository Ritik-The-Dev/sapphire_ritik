import { Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import { usePrefs } from "@/lib/prefs";
import { speechLangFor } from "@/lib/localize";
import { isSynthesisSupported, speak, stopSpeech } from "@/lib/speech";

/**
 * Read any text aloud. Built for citizens who cannot read comfortably: one large
 * button, no settings, and it stops automatically at the end.
 */
export function ListenButton({
  text,
  label,
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const { t, lang } = usePrefs();
  const [supported, setSupported] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setSupported(isSynthesisSupported());
    return () => {
      stopSpeech();
    };
  }, []);

  if (!supported || !text.trim()) return null;

  const caption = label ?? t("सुनो", "Listen");

  return (
    <button
      type="button"
      onClick={() => {
        if (playing) {
          stopSpeech();
          setPlaying(false);
          return;
        }
        const ok = speak(text, speechLangFor(lang), () => setPlaying(false));
        setPlaying(ok);
      }}
      aria-pressed={playing}
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-secondary/50 bg-card px-4 py-2 text-sm font-semibold text-secondary hover:bg-secondary/10 ${className}`}
    >
      <Volume2 className="h-4 w-4" aria-hidden="true" />
      {playing ? t("रोको", "Stop") : caption}
    </button>
  );
}
