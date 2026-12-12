import { Ear, Mic, Volume2 } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { speechSupport } from "../hooks/useSpeech";
import { Core } from "../components/Core";
import { Panel } from "../components/Panel";
import { MicButton } from "../components/Chat";

const COMMANDS = [
  ["Bonjour Jarvis", "Salutation et mise en route"],
  ["Jarvis, rappelle-moi d'appeler Pepper demain à 9 h", "Crée un rappel daté"],
  ["Quelles sont mes tâches ?", "Liste les tâches ouvertes"],
  ["Retiens que je préfère le thé au café", "Enregistre une préférence"],
  ["Quoi de neuf dans l'actualité tech ?", "Recherche web et synthèse"],
  ["Quelle heure est-il ?", "Date et heure"],
];

export function Voice() {
  const { state, levels, listen, interim, prefs, setPrefs, messages, send } = useJarvis();
  const last = [...messages].reverse().find((m) => m.role === "assistant" && m.content);
  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
      <Panel title="Voice Control" icon={<Mic size={14} />}>
        <div className="flex h-full flex-col items-center justify-center gap-5">
          <Core state={state} levels={levels} size={Math.min(320, window.innerWidth - 80)} onClick={listen} />
          <MicButton big />
          <div className="min-h-16 max-w-xl text-center" aria-live="polite">
            {state === "listening" ? <p className="text-xl text-amber">{interim || "Je vous écoute…"}</p>
              : last ? <p className="line-clamp-4 text-frost/80">{last.content}</p>
              : <p className="text-frost/50">Touchez le micro ou le réacteur, puis parlez.</p>}
          </div>
          {!speechSupport.recognition && prefs.sttEngine === "browser" && (
            <p className="rounded-xl border border-amber/40 bg-amber/10 px-4 py-2 text-sm text-amber">
              Ce navigateur ne prend pas en charge la reconnaissance vocale. Utilisez Chrome, Edge ou Safari, ou choisissez la reconnaissance OpenJarvis dans SETTINGS.
            </p>
          )}
        </div>
      </Panel>
      <div className="flex min-h-0 flex-col gap-4">
        <Panel title="Mot d'activation" icon={<Ear size={14} />}>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>Écoute permanente de « Jarvis »</span>
            <button type="button" role="switch" aria-checked={prefs.wakeWord} onClick={() => setPrefs({ wakeWord: !prefs.wakeWord })}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${prefs.wakeWord ? "bg-accent" : "bg-white/15"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-frost transition-all ${prefs.wakeWord ? "left-5.5" : "left-0.5"}`} />
            </button>
          </label>
          <p className="mt-2 text-xs text-frost/50">Le micro reste actif tant que l'onglet est ouvert ; dites « Jarvis, … » suivi de votre demande. Désactivez-le à tout moment. Le mot d'activation utilise la reconnaissance du navigateur (Chrome, Edge, Safari).</p>
          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3">
            <span className="flex items-center gap-2"><Volume2 size={16} /> Réponses vocales</span>
            <button type="button" role="switch" aria-checked={prefs.autoSpeak} onClick={() => setPrefs({ autoSpeak: !prefs.autoSpeak })}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${prefs.autoSpeak ? "bg-accent" : "bg-white/15"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-frost transition-all ${prefs.autoSpeak ? "left-5.5" : "left-0.5"}`} />
            </button>
          </label>
        </Panel>
        <Panel title="Commandes" className="flex-1">
          <ul className="scroll-thin h-full space-y-1.5 overflow-y-auto">
            {COMMANDS.map(([c, d]) => (
              <li key={c}>
                <button className="w-full rounded-xl border border-white/5 px-3 py-2 text-left hover:border-accent/40" onClick={() => send(c.replace(/^Jarvis, /, ""), { speak: true })}>
                  <span className="block text-accent">« {c} »</span>
                  <span className="text-xs text-frost/50">{d}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
