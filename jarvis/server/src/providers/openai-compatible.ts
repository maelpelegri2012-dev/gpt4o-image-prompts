import { runTool, WEB_SEARCH_TOOL, type ToolDef } from "../tools.js";
import { MAX_TOOL_ROUNDS, type ChatProvider, type ChatRequest } from "./types.js";

interface OaMsg {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
}

interface Opts { id: string; label: string; baseUrl: string; apiKey: string; model: string; requireKey: boolean; setupHint: string }

/**
 * Fournisseur générique pour toute API compatible OpenAI :
 * OpenAI, OpenJarvis (`jarvis serve`), Ollama, LM Studio, vLLM…
 */
export function openAiCompatibleProvider(o: Opts): ChatProvider {
  const configured = Boolean(o.baseUrl) && (!o.requireKey || Boolean(o.apiKey));

  async function resolveModel(signal: AbortSignal): Promise<string> {
    if (o.model) return o.model;
    const r = await fetch(`${o.baseUrl}/models`, { headers: headers(), signal });
    if (!r.ok) throw new Error(`Impossible de lister les modèles (${r.status})`);
    const j = (await r.json()) as { data?: { id: string }[] };
    const id = j.data?.[0]?.id;
    if (!id) throw new Error("Aucun modèle disponible sur ce serveur.");
    return id;
  }

  function headers(): Record<string, string> {
    return { "Content-Type": "application/json", ...(o.apiKey ? { Authorization: `Bearer ${o.apiKey}` } : {}) };
  }

  return {
    id: o.id, label: o.label, model: o.model || "auto", configured, setupHint: o.setupHint,
    async chat(req: ChatRequest) {
      const model = await resolveModel(req.signal);
      const defs: ToolDef[] = [...req.tools, WEB_SEARCH_TOOL];
      let tools: unknown[] | undefined = defs.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } }));
      const messages: OaMsg[] = [
        { role: "system", content: `${req.system}\n\n${req.context}` },
        ...req.messages.map((m) => ({ role: m.role, content: m.content })),
      ];
      let finalText = "";

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        let res = await fetch(`${o.baseUrl}/chat/completions`, {
          method: "POST", headers: headers(), signal: req.signal,
          body: JSON.stringify({ model, messages, stream: true, ...(tools ? { tools } : {}) }),
        });
        // Certains modèles locaux ne gèrent pas les outils : on réessaie sans.
        if (!res.ok && tools && res.status >= 400 && res.status < 500) {
          tools = undefined;
          res = await fetch(`${o.baseUrl}/chat/completions`, {
            method: "POST", headers: headers(), signal: req.signal,
            body: JSON.stringify({ model, messages, stream: true }),
          });
        }
        if (!res.ok || !res.body) throw new Error(`${o.label} a répondu ${res.status} : ${(await res.text()).slice(0, 300)}`);

        let text = "";
        const calls: { id: string; name: string; args: string }[] = [];
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") continue;
            let chunk: { choices?: { delta?: { content?: string; tool_calls?: { index: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[] };
            try { chunk = JSON.parse(data); } catch { continue; }
            const delta = chunk.choices?.[0]?.delta;
            if (delta?.content) { text += delta.content; req.onText(delta.content); }
            for (const tc of delta?.tool_calls ?? []) {
              const c = (calls[tc.index] ??= { id: "", name: "", args: "" });
              if (tc.id) c.id = tc.id;
              if (tc.function?.name) c.name += tc.function.name;
              if (tc.function?.arguments) c.args += tc.function.arguments;
            }
          }
        }
        finalText += text;
        const real = calls.filter(Boolean);
        if (!real.length) break;

        messages.push({
          role: "assistant", content: text || null,
          tool_calls: real.map((c, i) => ({ id: c.id || `call_${round}_${i}`, type: "function", function: { name: c.name, arguments: c.args || "{}" } })),
        });
        for (const [i, c] of real.entries()) {
          const id = c.id || `call_${round}_${i}`;
          req.onTool(c.name, "start");
          let out: string;
          try {
            const input = JSON.parse(c.args || "{}");
            if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("arguments invalides");
            out = await runTool(c.name, input, req.toolCtx);
            req.onTool(c.name, "end");
          } catch (e) {
            out = `Erreur : ${(e as Error).message}`;
            req.onTool(c.name, "end", "erreur");
          }
          messages.push({ role: "tool", tool_call_id: id, content: out });
        }
        if (finalText && !finalText.endsWith("\n")) { finalText += "\n"; req.onText("\n"); }
      }
      return finalText;
    },
  };
}
