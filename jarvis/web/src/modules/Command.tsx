import { Download, Eraser, FileText, MessageSquarePlus, Newspaper, Radio, Sunrise, Target, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { useJarvis } from "../hooks/useJarvis";
import { Panel } from "../components/Panel";
import { api } from "../lib/api";
import type { ModuleId } from "../components/Nav";

interface Action { id: string; label: string; desc: string; icon: typeof Zap; sensitive?: boolean; run: () => void | Promise<void> }

export function Command({ go }: { go: (m: ModuleId) => void }) {
  const { send, newConversation, speak, toast, confirm, refresh } = useJarvis();
  const ask = (prompt: string) => () => { newConversation(); go("chat"); setTimeout(() => send(prompt, { speak: true }), 50); };

  const exportData = async () => {
    const [memory, tasks, conversations] = await Promise.all([api.get("/memory"), api.get("/tasks"), api.get<{ id: string }[]>("/conversations")]);
    const full = await Promise.all(conversations.map((c) => api.get(`/conversations/${c.id}`)));
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), memory, tasks, conversations: full }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `jarvis-export-${new Date().toISOString().slice(0, 10)}.json` });
    a.click(); URL.revokeObjectURL(a.href);
    toast("Export terminé.", "succès");
  };

  const actions: Action[] = [
    { id: "brief", label: "Briefing du jour", desc: "Synthèse de vos tâches, rappels et priorités.", icon: Sunrise,
      run: ask("Fais-moi le briefing du jour : date, mes tâches et rappels ouverts classés par priorité, et une recommandation pour bien démarrer.") },
    { id: "news", label: "Veille technologique", desc: "Recherche web des actualités IA et tech du jour.", icon: Newspaper,
      run: ask("Recherche les actualités technologiques et IA les plus importantes du moment et résume-les en 5 points avec sources.") },
    { id: "plan", label: "Plan d'objectifs", desc: "Transforme vos objectifs en étapes concrètes.", icon: Target,
      run: ask("Analyse mes objectifs en cours et propose un plan d'action concret pour la semaine. Demande-moi avant de créer des tâches.") },
    { id: "summary", label: "Résumé de mémoire", desc: "Ce que JARVIS sait de vous, et ce qu'il pourrait oublier.", icon: FileText,
      run: ask("Résume ce que tu as en mémoire à mon sujet et signale ce qui te semble obsolète.") },
    { id: "new", label: "Nouvelle session", desc: "Ouvre une conversation vierge.", icon: MessageSquarePlus, run: () => { newConversation(); go("chat"); } },
    { id: "voice", label: "Test vocal", desc: "Vérifie la voix de synthèse.", icon: Radio, run: () => speak("Tous les systèmes sont opérationnels, Monsieur. Prêt quand vous l'êtes.") },
    { id: "export", label: "Exporter mes données", desc: "Télécharge mémoire, tâches et conversations (JSON).", icon: Download, run: exportData },
    { id: "purge", label: "Purger les tâches terminées", desc: "Supprime définitivement les tâches cochées.", icon: Eraser, sensitive: true,
      run: () => confirm({ label: "Supprimer définitivement toutes les tâches terminées ?", run: async () => {
        const tasks = await api.get<{ id: string; done: boolean }[]>("/tasks");
        await Promise.all(tasks.filter((t) => t.done).map((t) => api.del(`/tasks/${t.id}`)));
        refresh(); toast("Tâches terminées purgées.", "succès");
      } }) },
  ];

  return (
    <Panel title="Command Center" icon={<Zap size={14} />} className="h-full">
      <p className="mb-4 text-sm text-frost/55">Actions autorisées. Les opérations sensibles <span className="text-amber">(orange)</span> demandent une confirmation. Aucune commande système n'est exécutée.</p>
      <div className="scroll-thin grid max-h-full gap-3 overflow-y-auto pb-2 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map((a, i) => {
          const Icon = a.icon;
          return (
            <motion.button key={a.id} onClick={() => Promise.resolve(a.run()).catch((e) => toast((e as Error).message, "alerte"))}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}
              className={`glass group rounded-2xl p-4 text-left transition-shadow hover:glow-box ${a.sensitive ? "!border-amber/40" : ""}`}>
              <div className={`mb-3 grid h-11 w-11 place-items-center rounded-xl border ${a.sensitive ? "border-amber/50 text-amber" : "border-accent/40 text-accent"}`}><Icon size={20} /></div>
              <div className="font-display text-sm tracking-wider">{a.label}</div>
              <div className="mt-1 text-sm text-frost/55">{a.desc}</div>
            </motion.button>
          );
        })}
      </div>
    </Panel>
  );
}
