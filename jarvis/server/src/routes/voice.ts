import express, { Router } from "express";
import { config } from "../config.js";

/**
 * Voix OpenJarvis (https://github.com/open-jarvis/OpenJarvis) :
 * - synthèse Kokoro  → POST {base}/speech/synthesize  (WAV)
 * - transcription Whisper → POST {base}/speech/transcribe (multipart)
 * Le navigateur ne parle qu'à ce serveur ; OpenJarvis reste en local.
 */
export const voice = Router();
const base = () => config.openjarvis.baseUrl.replace(/\/$/, "");
const auth = (): Record<string, string> => (config.openjarvis.apiKey ? { Authorization: `Bearer ${config.openjarvis.apiKey}` } : {});

async function health(path: string) {
  try {
    const r = await fetch(`${base()}/speech/${path}`, { headers: auth(), signal: AbortSignal.timeout(2500) });
    if (!r.ok) return { available: false, reason: `OpenJarvis a répondu ${r.status}` };
    return (await r.json()) as { available: boolean; backend?: string; voice_id?: string; reason?: string };
  } catch {
    return { available: false, reason: "OpenJarvis injoignable (lancez `jarvis serve`)." };
  }
}

voice.get("/voice/status", async (_req, res) => {
  const [tts, stt] = await Promise.all([health("tts/health"), health("health")]);
  res.json({ tts: { ...tts, voice_id: config.openjarvis.ttsVoice }, stt });
});

voice.post("/voice/synthesize", async (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 5000) : "";
  if (!text) return res.status(400).json({ error: "Texte vide." });
  const speed = typeof req.body?.speed === "number" ? Math.min(2, Math.max(0.5, req.body.speed)) : undefined;
  try {
    const r = await fetch(`${base()}/speech/synthesize`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...auth() },
      body: JSON.stringify({ text, voice_id: config.openjarvis.ttsVoice, ...(speed ? { speed } : {}) }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) return res.status(502).json({ error: `Synthèse OpenJarvis indisponible (${r.status}).` });
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Cache-Control", "no-store");
    res.send(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.status(502).json({ error: "OpenJarvis injoignable pour la synthèse vocale." });
  }
});

voice.post(
  "/voice/transcribe",
  express.raw({ type: ["audio/*", "application/octet-stream"], limit: "15mb" }),
  async (req, res) => {
    const audio = req.body as Buffer;
    if (!Buffer.isBuffer(audio) || !audio.length) return res.status(400).json({ error: "Audio manquant." });
    const type = (req.get("content-type") ?? "audio/webm").split(";")[0];
    const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "mp4" : type.includes("wav") ? "wav" : "webm";
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(audio)], { type }), `voix.${ext}`);
    form.append("language", config.openjarvis.sttLanguage);
    form.append("hotwords", "Jarvis");
    try {
      const r = await fetch(`${base()}/speech/transcribe`, { method: "POST", headers: auth(), body: form, signal: AbortSignal.timeout(60_000) });
      const j = (await r.json().catch(() => ({}))) as { text?: string; detail?: string };
      if (!r.ok) return res.status(502).json({ error: `Transcription OpenJarvis : ${j.detail ?? r.status}` });
      res.json({ text: (j.text ?? "").trim() });
    } catch {
      res.status(502).json({ error: "OpenJarvis injoignable pour la transcription." });
    }
  },
);
