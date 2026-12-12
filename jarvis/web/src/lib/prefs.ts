import { useEffect, useState } from "react";

/** Préférences locales à l'appareil (voix, apparence). */
export interface Prefs {
  voiceName: string;
  rate: number;
  pitch: number;
  autoSpeak: boolean;
  wakeWord: boolean;
  accent: string;
  particles: boolean;
  /** Voix de synthèse : navigateur ou OpenJarvis (Kokoro, local). */
  ttsEngine: "browser" | "openjarvis";
  /** Reconnaissance : navigateur ou OpenJarvis (Whisper, local). */
  sttEngine: "browser" | "openjarvis";
}

export const ACCENTS: { name: string; a: string; b: string }[] = [
  { name: "Cyan Stark", a: "#00D9FF", b: "#087EFF" },
  { name: "Holographique", a: "#087EFF", b: "#00D9FF" },
  { name: "Réacteur orange", a: "#FF9D35", b: "#FF6A00" },
  { name: "Givre", a: "#EAF7FF", b: "#7CC8FF" },
];

const KEY = "jarvis.prefs";
const DEFAULTS: Prefs = { voiceName: "", rate: 1, pitch: 0.9, autoSpeak: true, wakeWord: false, accent: "#00D9FF", particles: true, ttsEngine: "browser", sttEngine: "browser" };

function read(): Prefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEFAULTS; }
}

export function applyAccent(a: string) {
  const match = ACCENTS.find((x) => x.a.toLowerCase() === a.toLowerCase());
  document.documentElement.style.setProperty("--accent", a);
  document.documentElement.style.setProperty("--accent-2", match?.b ?? a);
}

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(read);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(prefs));
    applyAccent(prefs.accent);
  }, [prefs]);
  return [prefs, (p: Partial<Prefs>) => setPrefs((old) => ({ ...old, ...p }))] as const;
}
