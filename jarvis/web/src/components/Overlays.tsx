import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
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
