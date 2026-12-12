import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Cpu, Server, XCircle } from "lucide-react";
import { api } from "../lib/api";
import type { VoiceStatus } from "../lib/types";
import { useJarvis } from "../hooks/useJarvis";
import { Panel } from "../components/Panel";
import { speechSupport } from "../hooks/useSpeech";

function fmtUptime(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min ${s % 60} s`;
}

export function System() {
  const { system, online } = useJarvis();
  const [vs, setVs] = useState<VoiceStatus | null>(null);
  useEffect(() => { api.get<VoiceStatus>("/voice/status").then(setVs).catch(() => setVs(null)); }, []);
  const Stat = ({ label, value }: { label: string; value: string | number }) => (
    <div className="rounded-xl border border-accent/15 p-3">
      <div className="label !text-[9px]">{label}</div>
      <div className="mt-1 font-display text-xl text-accent glow">{value}</div>
    </div>
  );
  const Check = ({ ok, label, hint }: { ok: boolean | null; label: string; hint?: string }) => (
    <li className="flex items-start gap-3 py-2">
      {ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-accent" /> : <XCircle size={18} className="mt-0.5 shrink-0 text-amber" />}
      <div><div>{label}</div>{hint && !ok && <div className="text-xs text-frost/50">{hint}</div>}</div>
    </li>
  );

  return (
    <div className="scroll-thin grid h-full min-h-0 auto-rows-max grid-cols-1 content-start gap-4 overflow-y-auto pb-2 lg:grid-cols-2">
      <Panel title="Diagnostic" icon={<Activity size={14} />}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Disponibilité" value={system ? fmtUptime(system.uptimeSec) : "—"} />
          <Stat label="RAM serveur" value={system ? `${system.memoryMb} Mo` : "—"} />
          <Stat label="Souvenirs" value={system?.counts.memory ?? "—"} />
          <Stat label="Tâches" value={system?.counts.tasks ?? "—"} />
        </div>
        <ul className="mt-4 divide-y divide-white/5">
          <Check ok={online} label="Serveur JARVIS" hint="Lancez `npm run dev` dans le dossier jarvis." />
          <Check ok={speechSupport.recognition} label="Reconnaissance vocale du navigateur" hint="Chrome, Edge ou Safari requis." />
          <Check ok={speechSupport.synthesis} label="Synthèse vocale" />
          <Check ok={vs?.tts.available ?? false} label="Voix OpenJarvis (Kokoro)" hint={vs?.tts.reason ?? "Optionnel : installez OpenJarvis avec la voix Kokoro."} />
          <Check ok={vs?.stt.available ?? false} label="Transcription OpenJarvis (Whisper)" hint={vs?.stt.reason ?? "Optionnel : installez OpenJarvis avec le module speech."} />
          <Check ok={window.isSecureContext} label="Contexte sécurisé (micro autorisé)" hint="Utilisez https:// ou localhost pour activer le micro." />
        </ul>
      </Panel>
      <Panel title="Moteurs IA" icon={<Server size={14} />}>
        <ul className="space-y-2">
          {(system?.providers ?? []).map((p) => (
            <li key={p.id} className={`rounded-xl border p-3 ${p.id === system?.active ? "border-accent/50" : "border-white/5"}`}>
              <div className="flex items-center justify-between">
                <span className="font-semibold">{p.label} {p.id === system?.active && <span className="ml-2 text-xs text-accent">ACTIF</span>}</span>
                <span className={`text-xs ${p.configured && p.reachable !== false ? "text-accent" : "text-amber"}`}>
                  {!p.configured ? "Non configuré" : p.reachable === false ? "Injoignable" : "Prêt"}
                </span>
              </div>
              <div className="text-sm text-frost/50">Modèle : {p.model}</div>
              {(!p.configured || p.reachable === false) && <div className="mt-1 text-xs text-frost/45">{p.setupHint}</div>}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Architecture" icon={<Cpu size={14} />} className="lg:col-span-2">
        <div className="grid gap-3 text-sm text-frost/70 md:grid-cols-3">
          <p><b className="text-accent">Interface</b> — React, TypeScript, Vite, Tailwind CSS et Framer Motion. Voix via la Web Speech API du navigateur, ou via OpenJarvis (Whisper + Kokoro) en local.</p>
          <p><b className="text-accent">Serveur</b> — Node.js/Express. Les clés API restent dans les variables d'environnement du serveur ; le navigateur ne les voit jamais.</p>
          <p><b className="text-accent">IA</b> — Moteurs interchangeables : Claude (Anthropic), OpenAI ou OpenJarvis en local. Outils : tâches, mémoire, recherche web, horloge.</p>
        </div>
      </Panel>
    </div>
  );
}
