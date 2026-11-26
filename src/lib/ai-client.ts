// Client-side helper that caches the AI status for the whole session, so the
// banner and the assistant page share one request.
import { fetchAiStatus } from "./ai.functions";

export type AiStatusLite = {
  ai: boolean;
  engine: string | null;
  model: string | null;
};

let pending: Promise<AiStatusLite> | null = null;

export function loadAiStatus(): Promise<AiStatusLite> {
  if (!pending) {
    pending = fetchAiStatus()
      .then((s) => ({ ai: s.ai, engine: s.engine, model: s.model }))
      .catch(() => ({ ai: false, engine: null, model: null }));
  }
  return pending;
}
