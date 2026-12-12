import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, KeyRound, X } from "lucide-react";
import { api } from "../lib/api";
import { useJarvis } from "../hooks/useJarvis";

const ICON = { info: Info, "succès": CheckCircle2, alerte: AlertTriangle };

export function Toasts() {
  const { toasts, dismissToast } = useJarvis();
  return (
    <div className="pointer-events-none fixed right-3 top-20 z-50 flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICON[t.level];
          return (
            <motion.div key={t.id} layout initial={{ opacity: 0, x: 40, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
              className={`glass pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 text-sm ${t.level === "alerte" ? "!border-amber/50" : ""}`}>
              <Icon size={18} className={t.level === "alerte" ? "mt-0.5 shrink-0 text-amber" : "mt-0.5 shrink-0 text-accent"} />
              <span className="flex-1">{t.text}</span>
              <button onClick={() => dismissToast(t.id)} aria-label="Fermer" className="text-frost/50 hover:text-frost"><X size={16} /></button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/** Confirmation obligatoire avant toute action sensible. */
export function ConfirmDialog() {
  const { confirmations, resolveConfirm } = useJarvis();
  const c = confirmations[0];
  return (
    <AnimatePresence>
      {c && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-ink/70 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
            initial={{ scale: 0.9, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
            className="glass hud-corners w-full max-w-md rounded-2xl p-6">
            <div className="mb-1 flex items-center gap-2 text-amber"><AlertTriangle size={18} /><span className="label !text-amber">Confirmation requise</span></div>
            <p id="confirm-title" className="mt-3 text-lg">{c.label}</p>
            <p className="mt-1 text-sm text-frost/55">Cette action est irréversible.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn" autoFocus onClick={() => resolveConfirm(c.id, false)}>Annuler</button>
              <button className="btn btn-amber" onClick={() => resolveConfirm(c.id, true)}>Confirmer</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Demande le jeton d'accès quand le serveur l'exige (ex. première ouverture depuis l'écran d'accueil de l'iPhone). */
export function TokenGate() {
  const { needsToken, refresh } = useJarvis();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    setBusy(true); setError(false);
    api.setToken(value.trim());
    try { await api.get("/system"); await refresh(); }
    catch { setError(true); }
    setBusy(false);
  };
  return (
    <AnimatePresence>
      {needsToken && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-ink/80 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.form onSubmit={submit} initial={{ scale: 0.92, y: 12 }} animate={{ scale: 1, y: 0 }}
            className="glass hud-corners w-full max-w-sm rounded-2xl p-6" aria-labelledby="token-title">
            <div className="flex items-center gap-2 text-accent"><KeyRound size={18} /><span className="label">Accès sécurisé</span></div>
            <p id="token-title" className="mt-3 text-lg">Identification requise, Monsieur.</p>
            <p className="mt-1 text-sm text-frost/60">Saisissez le jeton défini dans <code className="text-accent">JARVIS_ACCESS_TOKEN</code> sur votre ordinateur. Il reste enregistré sur cet appareil.</p>
            <input type="password" className="input mt-4" placeholder="Jeton d'accès" value={value} onChange={(e) => setValue(e.target.value)}
              autoComplete="current-password" autoFocus aria-label="Jeton d'accès" />
            {error && <p className="mt-2 text-sm text-amber">Jeton refusé. Vérifiez-le et réessayez.</p>}
            <button className="btn mt-4 w-full" disabled={!value.trim() || busy}>{busy ? "Vérification…" : "Déverrouiller"}</button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
