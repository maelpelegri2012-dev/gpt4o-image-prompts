import { useCallback, useEffect, useRef, useState } from "react";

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

export function useSynthesis(prefs: { voiceName: string; rate: number; pitch: number }) {
  const [speaking, setSpeaking] = useState(false);
  const voices = useVoices();

  const cancel = useCallback(() => { if (speechSupport.synthesis) speechSynthesis.cancel(); setSpeaking(false); }, []);

  const speak = useCallback((text: string, onEnd?: () => void) => {
    if (!speechSupport.synthesis) { onEnd?.(); return; }
    speechSynthesis.cancel();
    const clean = speakable(text);
    if (!clean) { onEnd?.(); return; }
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

  return { speak, cancel, speaking, voices: voices.filter((v) => v.lang.toLowerCase().startsWith("fr")) };
}
