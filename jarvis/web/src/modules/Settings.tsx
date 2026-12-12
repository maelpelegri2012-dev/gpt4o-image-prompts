import { useEffect, useState } from "react";
import { KeyRound, Palette, Server, Settings as Gear, Volume2 } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { Panel } from "../components/Panel";
import { api } from "../lib/api";
import { ACCENTS } from "../lib/prefs";
import type { ProviderId, Settings as S, VoiceStatus } from "../lib/types";

export function Settings() {
  const { prefs, setPrefs, voices, speak, system, refresh, toast } = useJarvis();
  const [s, setS] = useState<S | null>(null);
  const [token, setToken] = useState(localStorage.getItem("jarvis.token") ?? "");
  const [vs, setVs] = useState<VoiceStatus | null>(null);
  useEffect(() => { api.get<VoiceStatus>("/voice/status").then(setVs).catch(() => setVs(null)); }, []);

  useEffect(() => { api.get<S>("/settings").then(setS).catch((e) => toast(e.message, "alerte")); }, [toast]);

  const save = async (patch: Partial<S>) => {
    try { setS(await api.put<S>("/settings", patch)); refresh(); }
    catch (e) { toast((e as Error).message, "alerte"); }
  };

  return (
    <div className="scroll-thin grid h-full min-h-0 auto-rows-max grid-cols-1 content-start gap-4 overflow-y-auto pb-2 lg:grid-cols-2">
      <Panel title="Modèle IA" icon={<Server size={14} />}>
        {s && (
          <div className="space-y-3">
            <div className="grid gap-2">
              {(system?.providers ?? []).map((p) => (
                <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${s.provider === p.id ? "border-accent/60 bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]" : "border-white/10"}`}>
                  <input type="radio" name="provider" className="accent-[var(--accent)]" checked={s.provider === p.id} onChange={() => save({ provider: p.id })} />
                  <span className="flex-1">
                    <span className="block font-semibold">{p.label}</span>
                    <span className="text-xs text-frost/50">{p.configured ? (p.reachable === false ? "Injoignable" : "Configuré") : p.setupHint}</span>
                  </span>
                </label>
              ))}
            </div>
            <label className="block">
              <span className="label !text-[9px]">Modèle pour {s.provider}</span>
              <input className="input mt-1" placeholder="Par défaut (voir .env)" defaultValue={s.models[s.provider] ?? ""} key={s.provider}
                onBlur={(e) => save({ models: { ...s.models, [s.provider as ProviderId]: e.target.value } })} />
            </label>
            <label className="block">
              <span className="label !text-[9px]">Comment JARVIS vous appelle</span>
              <input className="input mt-1" defaultValue={s.userName} onBlur={(e) => e.target.value.trim() && save({ userName: e.target.value })} />
            </label>
          </div>
        )}
      </Panel>

      <Panel title="Voix" icon={<Volume2 size={14} />}>
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="label !text-[9px]">Synthèse vocale</span>
              <select className="input mt-1" value={prefs.ttsEngine} onChange={(e) => setPrefs({ ttsEngine: e.target.value as "browser" | "openjarvis" })}>
                <option value="browser">Navigateur</option>
                <option value="openjarvis">OpenJarvis · Kokoro (local)</option>
              </select>
              <span className={`mt-1 block text-[11px] ${vs?.tts.available ? "text-accent" : "text-frost/45"}`}>
                OpenJarvis : {vs?.tts.available ? `prêt (${vs.tts.backend ?? "tts"} · ${vs.tts.voice_id})` : vs?.tts.reason ?? "vérification…"}
              </span>
            </label>
            <label className="block">
              <span className="label !text-[9px]">Reconnaissance vocale</span>
              <select className="input mt-1" value={prefs.sttEngine} onChange={(e) => setPrefs({ sttEngine: e.target.value as "browser" | "openjarvis" })}>
                <option value="browser">Navigateur</option>
                <option value="openjarvis">OpenJarvis · Whisper (local)</option>
              </select>
              <span className={`mt-1 block text-[11px] ${vs?.stt.available ? "text-accent" : "text-frost/45"}`}>
                OpenJarvis : {vs?.stt.available ? `prêt (${vs.stt.backend ?? "stt"})` : vs?.stt.reason ?? "vérification…"}
              </span>
            </label>
          </div>
          <label className="block">
            <span className="label !text-[9px]">Voix française du navigateur</span>
            <select className="input mt-1" value={prefs.voiceName} onChange={(e) => setPrefs({ voiceName: e.target.value })}>
              <option value="">Automatique (meilleure voix disponible)</option>
              {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label !text-[9px]">Vitesse · {prefs.rate.toFixed(2)}</span>
            <input type="range" min={0.6} max={1.5} step={0.05} value={prefs.rate} onChange={(e) => setPrefs({ rate: +e.target.value })} className="w-full accent-[var(--accent)]" />
          </label>
          <label className="block">
            <span className="label !text-[9px]">Hauteur · {prefs.pitch.toFixed(2)}</span>
            <input type="range" min={0.5} max={1.5} step={0.05} value={prefs.pitch} onChange={(e) => setPrefs({ pitch: +e.target.value })} className="w-full accent-[var(--accent)]" />
          </label>
          <button className="btn" onClick={() => speak("Bonjour Monsieur. Voici ma nouvelle voix. J'espère qu'elle vous convient.")}><Volume2 size={16} /> Tester</button>
        </div>
      </Panel>

      <Panel title="Apparence" icon={<Palette size={14} />}>
        <div className="grid grid-cols-2 gap-2">
          {ACCENTS.map((a) => (
            <button key={a.a} onClick={() => setPrefs({ accent: a.a })}
              className={`flex items-center gap-3 rounded-xl border p-3 text-left ${prefs.accent.toLowerCase() === a.a.toLowerCase() ? "border-[var(--accent)]" : "border-white/10"}`}>
              <span className="h-6 w-6 rounded-full" style={{ background: `linear-gradient(135deg, ${a.a}, ${a.b})`, boxShadow: `0 0 12px ${a.a}` }} />
              {a.name}
            </button>
          ))}
        </div>
        <label className="mt-4 flex cursor-pointer items-center justify-between">
          <span>Particules animées</span>
          <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={prefs.particles} onChange={(e) => setPrefs({ particles: e.target.checked })} />
        </label>
      </Panel>

      <Panel title="Accès sécurisé" icon={<KeyRound size={14} />}>
        <p className="text-sm text-frost/60">Si le serveur définit <code className="text-accent">JARVIS_ACCESS_TOKEN</code> (accès depuis un autre appareil), saisissez-le ici. Il est stocké uniquement dans ce navigateur. Les clés API des moteurs IA ne se configurent jamais ici : elles restent dans le fichier <code className="text-accent">.env</code> du serveur.</p>
        <div className="mt-3 flex gap-2">
          <input type="password" className="input" placeholder="Jeton d'accès" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
          <button className="btn" onClick={() => { api.setToken(token.trim()); refresh(); toast("Jeton enregistré.", "succès"); }}><Gear size={16} /> OK</button>
        </div>
      </Panel>
    </div>
  );
}
