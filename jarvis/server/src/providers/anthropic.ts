import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { runTool } from "../tools.js";
import { MAX_TOOL_ROUNDS, type ChatProvider, type ChatRequest } from "./types.js";

/** Modèles qui acceptent le repli serveur en cas de refus (`fallbacks: "default"`). */
const FALLBACK_MODELS = /^claude-(opus-5|opus-5-5|sonnet-5-5|fable-5-1|fable-5-2)$/;

export function anthropicProvider(model = config.anthropic.model): ChatProvider {
  const configured = Boolean(config.anthropic.apiKey || process.env.ANTHROPIC_AUTH_TOKEN);
  return {
    id: "anthropic",
    label: "Anthropic Claude",
    model,
    configured,
    setupHint: "Ajoutez ANTHROPIC_API_KEY dans jarvis/.env (clé créée sur console.anthropic.com).",
    async chat(req: ChatRequest) {
      const client = new Anthropic();
      const tools: Anthropic.Beta.BetaToolUnion[] = [
        ...req.tools.map((t) => ({
          name: t.name,
          description: t.description,
          input_schema: t.parameters as Anthropic.Beta.BetaTool.InputSchema,
          eager_input_streaming: true,
        })),
        // Recherche web hébergée par Anthropic (module WEB INTELLIGENCE).
        { type: "web_search_20260318", name: "web_search", max_uses: 4 },
      ];

      const messages: Anthropic.Beta.BetaMessageParam[] = req.messages.map((m) => ({ role: m.role, content: m.content }));
      const fallback = FALLBACK_MODELS.test(model);
      let finalText = "";

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const stream = client.beta.messages.stream(
          {
            model,
            max_tokens: 16000,
            system: [
              { type: "text", text: req.system, cache_control: { type: "ephemeral" } },
              { type: "text", text: req.context },
            ],
            messages,
            tools,
            thinking: { type: "adaptive" },
            output_config: { effort: config.anthropic.effort },
            ...(fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
          },
          { signal: req.signal },
        );

        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
            finalText += ev.delta.text;
            req.onText(ev.delta.text);
          } else if (ev.type === "content_block_start" && ev.content_block.type === "server_tool_use") {
            req.onTool(ev.content_block.name, "start");
          } else if (ev.type === "content_block_start" && ev.content_block.type === "web_search_tool_result") {
            req.onTool("web_search", "end");
          }
        }
        const msg = await stream.finalMessage();

        if (msg.stop_reason === "refusal") {
          const note = "\n\nJe crains de ne pas pouvoir répondre à cette demande, Monsieur.";
          req.onText(note);
          return finalText + note;
        }

        messages.push({ role: "assistant", content: msg.content });
        if (msg.stop_reason === "pause_turn") continue;
        if (msg.stop_reason !== "tool_use") break;

        const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
        for (const block of msg.content) {
          if (block.type !== "tool_use") continue;
          req.onTool(block.name, "start");
          try {
            const input = block.input;
            if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("INVALID_JSON");
            const out = await runTool(block.name, input as Record<string, unknown>, req.toolCtx);
            results.push({ type: "tool_result", tool_use_id: block.id, content: out });
            req.onTool(block.name, "end");
          } catch (e) {
            results.push({ type: "tool_result", tool_use_id: block.id, content: `Erreur : ${(e as Error).message}`, is_error: true });
            req.onTool(block.name, "end", "erreur");
          }
        }
        messages.push({ role: "user", content: results });
        if (finalText && !finalText.endsWith("\n")) { finalText += "\n"; req.onText("\n"); }
      }
      return finalText;
    },
  };
}
