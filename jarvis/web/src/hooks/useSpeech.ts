import { useCallback, useEffect, useRef, useState } from "react";
import { headers } from "../lib/api";

/* Types minimaux de la Web Speech API (absents de lib.dom). */
interface SRAlternative { transcript: string }
interface SRResult { isFinal: boolean; 0: SRAlternative; length: number }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SR {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type SRCtor = new () => SR;

const Recognition: SRCtor | undefined =
  (window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }).SpeechRecognition ??
  (window as unknown as { webkitSpeechRecognition?: SRCtor }).webkitSpeechRecognition;

export const speechSupport = { recognition: Boolean(Recognition), synthesis: "speechSynthesis" in window };

const ERRORS: Record<string, string> = {
  "not-allowed": "Accès au microphone refusé. Autorisez-le dans les réglages du navigateur.",
  "service-not-allowed": "La reconnaissance vocale est bloquée par le navigateur.",
  "no-speech": "Je n'ai rien entendu, Monsieur.",
  "audio-capture": "Aucun microphone détecté.",
  network: "La reconnaissance vocale nécessite une connexion réseau.",
};

/** Reconnaissance vocale en français (écoute ponctuelle ou mot d'activation « Jarvis »). */
export function useRecognition(opts: { onFinal: (text: string) => void; onError: (msg: string) => void; wakeWord: boolean }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const rec = useRef<SR | null>(null);
  const mode = useRef<"command" | "wake" | null>(null);
  const cb = useRef(opts);
  cb.current = opts;

  const stop = useCallback(() => {
    mode.current = null;
    rec.current?.abort();
    rec.current = null;
    setListening(false);
    setInterim("");
  }, []);

  const start = useCallback((m: "command" | "wake") => {
    if (!Recognition) { cb.current.onError("Reconnaissance vocale non prise en charge. Utilisez Chrome, Edge ou Safari."); return; }
    rec.current?.abort();
    const r = new Recognition();
    r.lang = "fr-FR";
    r.interimResults = true;
    r.continuous = m === "wake";
    mode.current = m;

    r.onresult = (e) => {
      let finalText = "";
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript; else live += res[0].transcript;
      }
      if (mode.current === "command") {
        setInterim(live || finalText);
        if (finalText.trim()) { cb.current.onFinal(finalText.trim()); }
      } else if (mode.current === "wake") {
        const heard = (finalText || live).toLowerCase();
        if (finalText && /jarvis|jarvice|djarvis/.test(heard)) {
          // « Jarvis, ajoute une tâche… » → la commande suit le mot d'activation.
          const after = finalText.replace(/^.*?(jarvis|jarvice|djarvis)[,\s]*/i, "").trim();
          cb.current.onFinal(after || finalText.trim());
        }
      }
    };
    r.onerror = (e) => {
      if (e.error === "aborted" || (e.error === "no-speech" && mode.current === "wake")) return;
      cb.current.onError(ERRORS[e.error] ?? `Erreur de reconnaissance vocale (${e.error}).`);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") mode.current = null;
    };
    r.onend = () => {
      // En mode « mot d'activation », on relance l'écoute tant qu'elle est active.
      if (mode.current === "wake" && rec.current === r) {
        try { r.start(); return; } catch { /* ignore */ }
      }
      if (rec.current === r) { rec.current = null; setListening(false); setInterim(""); mode.current = null; }
    };
    rec.current = r;
    try { r.start(); setListening(true); } catch { setListening(false); }
  }, []);

  useEffect(() => () => rec.current?.abort(), []);
  return { listening, interim, start, stop, mode };
}

/** Choisit une voix française naturelle, de préférence masculine et de haute qualité. */
function pickVoice(voices: SpeechSynthesisVoice[], wanted: string) {
  if (wanted) { const v = voices.find((x) => x.name === wanted); if (v) return v; }
  const fr = voices.filter((v) => v.lang.toLowerCase().startsWith("fr"));
  const score = (v: SpeechSynthesisVoice) =>
    (/(natural|neural|premium|enhanced|online)/i.test(v.name) ? 4 : 0) +
    (/(thomas|henri|paul|daniel|nicolas|claude|male|homme)/i.test(v.name) ? 2 : 0) +
    (v.lang === "fr-FR" ? 1 : 0);
  return fr.sort((a, b) => score(b) - score(a))[0];
}

export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!speechSupport.synthesis) return;
    const load = () => setVoices(speechSynthesis.getVoices());
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

/** Nettoie le texte avant lecture (Markdown, URL, emojis). */
function speakable(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " (bloc de code) ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_#>`|~]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Regroupe les phrases en morceaux courts pour une synthèse rapide et fluide. */
function chunks(text: string, max = 280) {
  const parts = text.match(/[^.!?…]+[.!?…]*/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > max && cur) { out.push(cur.trim()); cur = ""; }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

async function fetchOpenJarvisAudio(text: string, speed: number, signal: AbortSignal): Promise<string> {
  const r = await fetch("/api/voice/synthesize", { method: "POST", headers: headers(), body: JSON.stringify({ text, speed }), signal });
  if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? `Erreur ${r.status}`);
  return URL.createObjectURL(await r.blob());
}

export function useSynthesis(prefs: { voiceName: string; rate: number; pitch: number; ttsEngine: "browser" | "openjarvis" }, onEngineError?: (msg: string) => void) {
  const [speaking, setSpeaking] = useState(false);
  const voices = useVoices();
  const job = useRef<{ abort: AbortController; audio?: HTMLAudioElement } | null>(null);
  const errCb = useRef(onEngineError);
  errCb.current = onEngineError;

  const cancel = useCallback(() => {
    if (job.current) { job.current.abort.abort(); job.current.audio?.pause(); job.current = null; }
    if (speechSupport.synthesis) speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speakBrowser = useCallback((clean: string, onEnd?: () => void) => {
    if (!speechSupport.synthesis) { onEnd?.(); return; }
    // On découpe par phrases : plus fluide et évite les coupures de certains navigateurs.
    const parts = clean.match(/[^.!?…]+[.!?…]*/g) ?? [clean];
    const voice = pickVoice(voices, prefs.voiceName);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p.trim());
      u.lang = voice?.lang ?? "fr-FR";
      if (voice) u.voice = voice;
      u.rate = prefs.rate;
      u.pitch = prefs.pitch;
      if (i === 0) u.onstart = () => setSpeaking(true);
      if (i === parts.length - 1) {
        u.onend = () => { setSpeaking(false); onEnd?.(); };
        u.onerror = () => { setSpeaking(false); onEnd?.(); };
      }
      speechSynthesis.speak(u);
    });
  }, [voices, prefs.voiceName, prefs.rate, prefs.pitch]);

  /** Voix OpenJarvis : on synthétise le morceau suivant pendant la lecture du précédent. */
  const speakOpenJarvis = useCallback(async (clean: string, onEnd?: () => void) => {
    const abort = new AbortController();
    const current: { abort: AbortController; audio?: HTMLAudioElement } = { abort };
    job.current = current;
    const list = chunks(clean);
    const urls: Promise<string>[] = [];
    const prefetch = (i: number) => { if (i < list.length && !urls[i]) urls[i] = fetchOpenJarvisAudio(list[i], prefs.rate, abort.signal); };
    try {
      prefetch(0);
      for (let i = 0; i < list.length; i++) {
        const url = await urls[i];
        prefetch(i + 1);
        if (abort.signal.aborted) { URL.revokeObjectURL(url); return; }
        const audio = new Audio(url);
        current.audio = audio;
        setSpeaking(true);
        await new Promise<void>((resolve) => {
          audio.onended = audio.onerror = () => resolve();
          abort.signal.addEventListener("abort", () => resolve(), { once: true });
          audio.play().catch(() => resolve());
        });
        URL.revokeObjectURL(url);
        if (abort.signal.aborted) return;
      }
      setSpeaking(false);
      onEnd?.();
    } catch (e) {
      if (abort.signal.aborted) return;
      setSpeaking(false);
      errCb.current?.(`${(e as Error).message} Retour à la voix du navigateur.`);
      speakBrowser(clean, onEnd);
    } finally {
      if (job.current === current) job.current = null;
    }
  }, [prefs.rate, speakBrowser]);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    cancel();
    const clean = speakable(text);
    if (!clean) { onEnd?.(); return; }
    if (prefs.ttsEngine === "openjarvis") speakOpenJarvis(clean, onEnd);
    else speakBrowser(clean, onEnd);
  }, [cancel, prefs.ttsEngine, speakOpenJarvis, speakBrowser]);

  return { speak, cancel, speaking, voices: voices.filter((v) => v.lang.toLowerCase().startsWith("fr")) };
}

/**
 * Enregistre la voix et la fait transcrire par OpenJarvis (Whisper, local).
 * Fonctionne dans tous les navigateurs récents, Firefox compris.
 * L'enregistrement s'arrête seul après un court silence.
 */
export function useRecorder(opts: { onFinal: (text: string) => void; onError: (msg: string) => void }) {
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("");
  const cb = useRef(opts);
  cb.current = opts;
  const ref = useRef<{ rec: MediaRecorder; stream: MediaStream; ctx: AudioContext; raf: number; cancelled: boolean } | null>(null);

  const cleanup = () => {
    const r = ref.current;
    if (!r) return;
    cancelAnimationFrame(r.raf);
    r.stream.getTracks().forEach((t) => t.stop());
    r.ctx.close().catch(() => {});
    ref.current = null;
  };

  const stop = useCallback((cancelled = false) => {
    const r = ref.current;
    if (!r) return;
    r.cancelled = cancelled;
    if (r.rec.state !== "inactive") r.rec.stop();
  }, []);

  const start = useCallback(async () => {
    if (ref.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      cb.current.onError("Enregistrement audio non pris en charge par ce navigateur."); return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      cb.current.onError("Accès au microphone refusé. Autorisez-le dans les réglages du navigateur."); return;
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    const parts: Blob[] = [];
    const t0 = performance.now();
    let heard = false;
    let lastVoice = t0;

    ref.current = { rec, stream, ctx, raf: 0, cancelled: false };
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = async () => {
      const cancelled = ref.current?.cancelled ?? true;
      cleanup();
      setListening(false);
      if (cancelled || !heard) { setStatus(""); if (!cancelled) cb.current.onError("Je n'ai rien entendu, Monsieur."); return; }
      setStatus("Transcription…");
      try {
        const blob = new Blob(parts, { type: rec.mimeType || "audio/webm" });
        const r = await fetch("/api/voice/transcribe", { method: "POST", headers: { ...headers(), "Content-Type": blob.type }, body: blob });
        const j = (await r.json().catch(() => ({}))) as { text?: string; error?: string };
        if (!r.ok) throw new Error(j.error ?? `Erreur ${r.status}`);
        if (j.text) cb.current.onFinal(j.text); else cb.current.onError("Je n'ai pas compris, pouvez-vous répéter ?");
      } catch (e) {
        cb.current.onError((e as Error).message);
      } finally {
        setStatus("");
      }
    };

    // Détection d'activité vocale très simple (niveau RMS).
    const tick = () => {
      if (!ref.current) return;
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const rms = Math.sqrt(sum / buf.length);
      const now = performance.now();
      if (rms > 0.02) { heard = true; lastVoice = now; }
      if ((heard && now - lastVoice > 1300) || (!heard && now - t0 > 7000) || now - t0 > 25000) { stop(); return; }
      ref.current.raf = requestAnimationFrame(tick);
    };
    rec.start(250);
    setListening(true);
    setStatus("");
    ref.current.raf = requestAnimationFrame(tick);
  }, [stop]);

  useEffect(() => () => { if (ref.current) { ref.current.cancelled = true; ref.current.rec.stop(); cleanup(); } }, []);
  return { listening, status, start, stop };
}
