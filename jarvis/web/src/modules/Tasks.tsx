import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ListTodo, Plus, Trash2 } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { Panel, Empty } from "../components/Panel";
import { api } from "../lib/api";
import type { Task } from "../lib/types";
import { formatDue } from "./shared";

const KINDS: Task["kind"][] = ["tâche", "rappel", "objectif"];

export function Tasks() {
  const { tasks, refresh, toast, confirm } = useJarvis();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Task["kind"]>("tâche");
  const [priority, setPriority] = useState<Task["priority"]>("normale");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState<"ouvertes" | "toutes" | Task["kind"]>("ouvertes");

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await api.post("/tasks", { title, kind, priority, due: due || undefined });
      setTitle(""); setDue("");
      toast("Ajouté, Monsieur.", "succès");
      refresh();
    } catch (err) { toast((err as Error).message, "alerte"); }
  };
  const toggle = async (t: Task) => { await api.patch(`/tasks/${t.id}`, { done: !t.done }); refresh(); };

  const list = tasks.filter((t) => filter === "toutes" ? true : filter === "ouvertes" ? !t.done : t.kind === filter);
  const doneCount = tasks.filter((t) => t.done).length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Nouvelle entrée" icon={<Plus size={14} />}>
          <form onSubmit={add} className="space-y-3">
            <input className="input" placeholder="Ex. Réviser le prototype Mark II" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Intitulé" />
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 p-1">
              {KINDS.map((k) => (
                <button type="button" key={k} onClick={() => setKind(k)} className={`rounded-lg py-1.5 text-sm capitalize ${kind === k ? "bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-accent" : "text-frost/60"}`}>{k}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])} aria-label="Priorité">
                <option value="basse">Priorité basse</option><option value="normale">Priorité normale</option><option value="haute">Priorité haute</option>
              </select>
              <input type="datetime-local" className="input" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Échéance" />
            </div>
            <button className="btn w-full" disabled={!title.trim()}><Plus size={16} /> Ajouter</button>
          </form>
        </Panel>
        <Panel title="Progression">
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" className="text-white/10" strokeWidth="8" />
              <motion.circle cx="50" cy="50" r="42" fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={264} initial={{ strokeDashoffset: 264 }} animate={{ strokeDashoffset: 264 - (264 * progress) / 100 }} transition={{ duration: 1 }} />
            </svg>
            <div>
              <div className="font-display text-3xl text-accent glow">{progress}%</div>
              <div className="text-sm text-frost/55">{doneCount} terminée(s) sur {tasks.length}</div>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="Task Manager" icon={<ListTodo size={14} />}
        actions={
          <select className="input !w-auto !py-1 text-sm" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} aria-label="Filtre">
            <option value="ouvertes">Ouvertes</option><option value="toutes">Toutes</option>
            <option value="tâche">Tâches</option><option value="rappel">Rappels</option><option value="objectif">Objectifs</option>
          </select>
        }>
        <div className="scroll-thin h-full overflow-y-auto">
          {list.length === 0 ? <Empty>Rien à signaler. Vous pouvez aussi dire : « Jarvis, rappelle-moi… »</Empty> : (
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {list.map((t) => (
                  <motion.li key={t.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${t.done ? "border-white/5 opacity-55" : t.priority === "haute" ? "border-amber/40" : "border-accent/20"}`}>
                    <button onClick={() => toggle(t)} aria-label={t.done ? "Rouvrir" : "Terminer"}
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${t.done ? "border-accent bg-accent text-ink" : "border-accent/50 hover:bg-[color-mix(in_srgb,var(--accent)_15%,transparent)]"}`}>
                      {t.done && <Check size={14} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={`truncate ${t.done ? "line-through" : ""}`}>{t.title}</div>
                      <div className="flex flex-wrap gap-x-3 text-[12px] text-frost/45">
                        <span className="capitalize">{t.kind}</span>
                        <span className={t.priority === "haute" ? "text-amber" : ""}>{t.priority}</span>
                        {t.due && <span>⏱ {formatDue(t.due)}</span>}
                      </div>
                    </div>
                    <button aria-label="Supprimer" className="text-frost/35 hover:text-amber"
                      onClick={() => confirm({ label: `Supprimer « ${t.title} » ?`, run: async () => { await api.del(`/tasks/${t.id}`); refresh(); } })}>
                      <Trash2 size={16} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
