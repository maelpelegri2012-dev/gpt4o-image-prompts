import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Configuration lue uniquement côté serveur. Les clés API ne quittent jamais ce processus. */
export const config = {
  host: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.PORT ?? 8787),
  /** Jeton optionnel exigé par l'API si tu exposes JARVIS au-delà de ta machine. */
  accessToken: process.env.JARVIS_ACCESS_TOKEN ?? "",
  dataDir: path.resolve(process.env.JARVIS_DATA_DIR ?? path.join(here, "..", "..", "data")),
  webDist: path.resolve(here, "..", "..", "web", "dist"),

  defaultProvider: (process.env.AI_PROVIDER ?? "anthropic") as ProviderId,
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? "",
    model: process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5",
    effort: (process.env.ANTHROPIC_EFFORT ?? "low") as "low" | "medium" | "high" | "xhigh" | "max",
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY ?? "",
    baseUrl: process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
    model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  },
  /** OpenJarvis (https://github.com/open-jarvis/OpenJarvis) expose une API compatible OpenAI via `jarvis serve`. */
  openjarvis: {
    apiKey: process.env.OPENJARVIS_API_KEY ?? "",
    baseUrl: process.env.OPENJARVIS_BASE_URL ?? "http://127.0.0.1:8000/v1",
    model: process.env.OPENJARVIS_MODEL ?? "",
    /** Voix Kokoro française (préfixe « f »). */
    ttsVoice: process.env.OPENJARVIS_TTS_VOICE ?? "ff_siwis",
    sttLanguage: process.env.OPENJARVIS_STT_LANGUAGE ?? "fr",
  },
  tavilyApiKey: process.env.TAVILY_API_KEY ?? "",
};

export type ProviderId = "anthropic" | "openai" | "openjarvis";
