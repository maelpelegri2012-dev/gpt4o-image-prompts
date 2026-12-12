import { Router } from "express";
import { db, persist, newId, now, type Conversation } from "../lib/store.js";
import { getProvider } from "../providers/index.js";
import { PERSONA, dynamicContext } from "../persona.js";
import { TOOLS } from "../tools.js";

export const chat = Router();

const HISTORY_LIMIT = 30;

/** POST /api/chat — réponse diffusée en Server-Sent Events. */
chat.post("/chat", async (req, res) => {
  const text = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!text) return res.status(400).json({ error: "Message vide." });
  if (text.length > 8000) return res.status(400).json({ error: "Message trop long (8000 caractères max)." });

  let convo = db.conversations.find((c) => c.id === req.body?.conversationId);
  if (!convo) {
    convo = { id: newId(), title: text.slice(0, 60), createdAt: now(), updatedAt: now(), messages: [] } satisfies Conversation;
    db.conversations.unshift(convo);
  }
  convo.messages.push({ role: "user", content: text, at: now() });
  convo.updatedAt = now();
  persist();

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  const send = (event: string, data: unknown) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  send("meta", { conversationId: convo.id });

  const provider = getProvider();
  if (!provider.configured) {
    send("error", { message: `Moteur IA « ${provider.label} » non configuré. ${provider.setupHint}` });
    return res.end();
  }

  const abort = new AbortController();
  res.on("close", () => { if (!res.writableFinished) abort.abort(); });

  try {
    const answer = await provider.chat({
      system: PERSONA,
      context: dynamicContext(),
      messages: convo.messages.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role, content: m.content })),
      tools: TOOLS,
      toolCtx: { emitConfirm: (a) => send("confirm", a) },
      signal: abort.signal,
      onText: (d) => send("delta", { text: d }),
      onTool: (name, phase, detail) => send("tool", { name, phase, detail }),
    });
    convo.messages.push({ role: "assistant", content: answer.trim() || "…", at: now() });
    convo.updatedAt = now();
    persist();
    send("done", { provider: provider.label, model: provider.model });
  } catch (e) {
    if (!abort.signal.aborted) {
      const err = e as { status?: number; message?: string };
      const msg =
        err.status === 401 ? "Clé API refusée. Vérifiez la configuration du serveur." :
        err.status === 429 ? "Limite de requêtes atteinte. Réessayez dans un instant." :
        err.status === 529 || err.status === 503 ? "Le service IA est surchargé. Réessayez dans un instant." :
        /fetch failed|ECONNREFUSED/.test(err.message ?? "") ? `Impossible de joindre ${provider.label}. Le serveur est-il démarré ?` :
        `Erreur du moteur IA : ${err.message ?? "inconnue"}`;
      console.error("[chat]", e);
      send("error", { message: msg });
    }
  }
  res.end();
});

chat.get("/conversations", (_req, res) => {
  res.json(db.conversations.map(({ messages, ...c }) => ({ ...c, count: messages.length })));
});
chat.get("/conversations/:id", (req, res) => {
  const c = db.conversations.find((x) => x.id === req.params.id);
  c ? res.json(c) : res.status(404).json({ error: "Conversation introuvable." });
});
chat.delete("/conversations/:id", (req, res) => {
  db.conversations = db.conversations.filter((x) => x.id !== req.params.id);
  persist();
  res.json({ ok: true });
});
