import { config, type ProviderId } from "../config.js";
import { db } from "../lib/store.js";
import { anthropicProvider } from "./anthropic.js";
import { openAiCompatibleProvider } from "./openai-compatible.js";
import type { ChatProvider } from "./types.js";

/** Registre des moteurs IA. Ajouter un fournisseur = ajouter une entrée ici. */
export function getProvider(id: ProviderId = db.settings.provider): ChatProvider {
  const model = db.settings.models[id];
  switch (id) {
    case "openai":
      return openAiCompatibleProvider({
        id, label: "OpenAI", baseUrl: config.openai.baseUrl, apiKey: config.openai.apiKey,
        model: model || config.openai.model, requireKey: true,
        setupHint: "Ajoutez OPENAI_API_KEY dans jarvis/.env.",
      });
    case "openjarvis":
      return openAiCompatibleProvider({
        id, label: "OpenJarvis (local)", baseUrl: config.openjarvis.baseUrl, apiKey: config.openjarvis.apiKey,
        model: model || config.openjarvis.model, requireKey: false,
        setupHint: "Installez OpenJarvis puis lancez `jarvis serve` (API sur http://127.0.0.1:8000/v1).",
      });
    case "anthropic":
    default:
      return anthropicProvider(model || config.anthropic.model);
  }
}

export const PROVIDER_IDS: ProviderId[] = ["anthropic", "openai", "openjarvis"];
