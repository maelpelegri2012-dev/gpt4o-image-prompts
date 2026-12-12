import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, Trash2, X } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { api } from "../lib/api";
import { NotificationList } from "../modules/shared";

export function NotificationsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifications, refresh, confirm } = useJarvis();
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }}
            className="glass fixed inset-y-0 right-0 z-50 flex w-[min(92vw,400px)] flex-col rounded-l-2xl p-4" aria-label="Notifications">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-accent"><Bell size={18} /><span className="label">Notifications</span></div>
              <div className="flex gap-1">
                <button className="btn btn-ghost !p-2" title="Tout marquer comme lu" onClick={async () => { await api.post("/notifications/read"); refresh(); }}><CheckCheck size={18} /></button>
                <button className="btn btn-ghost !p-2" title="Tout effacer" onClick={() => confirm({ label: "Effacer toutes les notifications ?", run: async () => { await api.del("/notifications"); refresh(); } })}><Trash2 size={18} /></button>
                <button className="btn btn-ghost !p-2" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
              </div>
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto"><NotificationList items={notifications} /></div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
