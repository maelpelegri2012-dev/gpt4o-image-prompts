import { Router } from "express";
import { db, persist, newId, now, notify, type Task } from "../lib/store.js";
import { webSearch } from "../lib/search.js";
import { getProvider, PROVIDER_IDS } from "../providers/index.js";
import { config, type ProviderId } from "../config.js";

export const data = Router();
const s = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// ── Mémoire ────────────────────────────────────────────────
data.get("/memory", (_req, res) => res.json(db.memory));
data.post("/memory", (req, res) => {
  const content = s(req.body?.content);
  if (!content) return res.status(400).json({ error: "Contenu vide." });
  const m = { id: newId(), content, category: s(req.body?.category, 40) || "autre", createdAt: now() };
  db.memory.unshift(m); persist();
  res.json(m);
});
data.delete("/memory/:id", (req, res) => {
  db.memory = db.memory.filter((m) => m.id !== req.params.id); persist();
  res.json({ ok: true });
});
data.delete("/memory", (_req, res) => { db.memory = []; persist(); res.json({ ok: true }); });

// ── Tâches ─────────────────────────────────────────────────
data.get("/tasks", (_req, res) => res.json(db.tasks));
data.post("/tasks", (req, res) => {
  const title = s(req.body?.title, 300);
  if (!title) return res.status(400).json({ error: "Intitulé vide." });
  const t: Task = {
    id: newId(), title, notes: s(req.body?.notes) || undefined, due: s(req.body?.due, 40) || undefined,
    kind: (["tâche", "rappel", "objectif"] as const).find((k) => k === req.body?.kind) ?? "tâche",
    priority: (["basse", "normale", "haute"] as const).find((p) => p === req.body?.priority) ?? "normale",
    done: false, createdAt: now(),
  };
  db.tasks.unshift(t); persist();
  res.json(t);
});
data.patch("/tasks/:id", (req, res) => {
  const t = db.tasks.find((x) => x.id === req.params.id);
  if (!t) return res.status(404).json({ error: "Tâche introuvable." });
  if (typeof req.body?.done === "boolean") { t.done = req.body.done; t.completedAt = t.done ? now() : undefined; }
  if (s(req.body?.title)) t.title = s(req.body.title, 300);
  persist();
  res.json(t);
});
data.delete("/tasks/:id", (req, res) => {
  db.tasks = db.tasks.filter((t) => t.id !== req.params.id); persist();
  res.json({ ok: true });
});

// ── Notifications ──────────────────────────────────────────
data.get("/notifications", (_req, res) => res.json(db.notifications));
data.post("/notifications/read", (_req, res) => { db.notifications.forEach((n) => (n.read = true)); persist(); res.json({ ok: true }); });
data.delete("/notifications", (_req, res) => { db.notifications = []; persist(); res.json({ ok: true }); });

// ── Recherche web ──────────────────────────────────────────
data.get("/search", async (req, res) => {
  const q = s(req.query.q, 300);
  if (!q) return res.status(400).json({ error: "Requête vide." });
  try { res.json(await webSearch(q)); }
  catch (e) { res.status(502).json({ error: (e as Error).message }); }
});

// ── Réglages & système ─────────────────────────────────────
data.get("/settings", (_req, res) => res.json(db.settings));
data.put("/settings", (req, res) => {
  const b = req.body ?? {};
  if (PROVIDER_IDS.includes(b.provider)) db.settings.provider = b.provider as ProviderId;
  if (b.models && typeof b.models === "object") {
    for (const id of PROVIDER_IDS) if (typeof b.models[id] === "string") db.settings.models[id] = s(b.models[id], 120);
  }
  if (s(b.userName, 60)) db.settings.userName = s(b.userName, 60);
  if (typeof b.memoryEnabled === "boolean") db.settings.memoryEnabled = b.memoryEnabled;
  persist();
  notify("info", "Réglages enregistrés");
  res.json(db.settings);
});

const started = Date.now();
data.get("/system", async (_req, res) => {
  const providers = await Promise.all(PROVIDER_IDS.map(async (id) => {
    const p = getProvider(id);
    let reachable: boolean | null = null;
    if (id === "openjarvis") {
      try {
        const r = await fetch(`${config.openjarvis.baseUrl}/models`, { signal: AbortSignal.timeout(1500) });
        reachable = r.ok;
      } catch { reachable = false; }
    }
    // Aucune clé n'est jamais renvoyée : seulement l'état « configuré ».
    return { id, label: p.label, model: p.model, configured: p.configured, reachable, setupHint: p.setupHint };
  }));
  const mem = process.memoryUsage();
  res.json({
    active: db.settings.provider,
    providers,
    uptimeSec: Math.round((Date.now() - started) / 1000),
    node: process.version,
    memoryMb: Math.round(mem.rss / 1e6),
    counts: { memory: db.memory.length, tasks: db.tasks.filter((t) => !t.done).length, conversations: db.conversations.length },
  });
});
