import { useEffect, useState, type FormEvent } from "react";
import { Brain, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { Panel, Empty } from "../components/Panel";
import { api } from "../lib/api";
import type { MemoryFact, Settings } from "../lib/types";
import { ago } from "./shared";

const CATS = ["préférence", "personnel", "travail", "projet", "autre"];

export function Memory() {
  const { toast, confirm, refresh: refreshAll } = useJarvis();
  const [items, setItems] = useState<MemoryFact[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("préférence");
  const [q, setQ] = useState("");

  const load = async () => {
    try { setItems(await api.get("/memory")); setSettings(await api.get("/settings")); }
    catch (e) { toast((e as Error).message, "alerte"); }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    await api.post("/memory", { content, category });
    setContent(""); toast("C'est noté, Monsieur.", "succès"); load(); refreshAll();
  };
  const toggleMemory = async () => {
    if (!settings) return;
    setSettings(await api.put<Settings>("/settings", { memoryEnabled: !settings.memoryEnabled }));
  };

  const shown = items.filter((m) => m.content.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Mémoriser" icon={<Plus size={14} />}>
          <form onSubmit={add} className="space-y-3">
            <textarea className="input min-h-24" placeholder="Ex. Je préfère des réponses courtes le matin." value={content} onChange={(e) => setContent(e.target.value)} aria-label="Information à retenir" />
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Catégorie">
              {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button className="btn w-full" disabled={!content.trim()}><Brain size={16} /> Enregistrer</button>
          </form>
        </Panel>
        <Panel title="Confidentialité" icon={<ShieldCheck size={14} />}>
          <p className="text-sm text-frost/65">JARVIS ne retient que ce que vous l'autorisez à conserver. Les données restent sur votre serveur, dans <code className="text-accent">data/jarvis-db.json</code>. Mots de passe et numéros de carte sont refusés.</p>
          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3">
            <span>Mémoire persistante</span>
            <button type="button" role="switch" aria-checked={settings?.memoryEnabled ?? false} onClick={toggleMemory}
              className={`relative h-6 w-11 rounded-full transition-colors ${settings?.memoryEnabled ? "bg-accent" : "bg-white/15"}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-frost transition-all ${settings?.memoryEnabled ? "left-5.5" : "left-0.5"}`} />
            </button>
          </label>
          <button className="btn btn-amber mt-4 w-full" disabled={!items.length}
            onClick={() => confirm({ label: `Effacer les ${items.length} souvenirs ?`, run: async () => { await api.del("/memory"); load(); refreshAll(); toast("Mémoire effacée.", "succès"); } })}>
            <Trash2 size={16} /> Tout oublier
          </button>
        </Panel>
      </div>

      <Panel title={`Memory · ${items.length}`} icon={<Brain size={14} />}
        actions={<input className="input !w-48 !py-1 text-sm" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher dans la mémoire" />}>
        <div className="scroll-thin h-full overflow-y-auto">
          {!shown.length ? <Empty>Aucun souvenir. Dites par exemple : « Jarvis, retiens que je bois mon café sans sucre. »</Empty> : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {shown.map((m) => (
                <li key={m.id} className="group rounded-xl border border-accent/20 bg-night/40 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="rounded-full border border-accent/30 px-2 text-[11px] text-accent">{m.category}</span>
                    <button aria-label="Oublier" className="text-frost/35 hover:text-amber"
                      onClick={() => confirm({ label: `Oublier « ${m.content} » ?`, run: async () => { await api.del(`/memory/${m.id}`); load(); refreshAll(); } })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="text-[15px]">{m.content}</p>
                  <p className="mt-1 text-[11px] text-frost/40">{ago(m.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
