import { useState, type FormEvent } from "react";
import { ExternalLink, Globe, Loader2, Search, Sparkles } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { Panel, Empty } from "../components/Panel";
import { api } from "../lib/api";
import type { SearchResult } from "../lib/types";
import type { ModuleId } from "../components/Nav";

export function Web({ go }: { go: (m: ModuleId) => void }) {
  const { send, toast } = useJarvis();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    try { setResults(await api.get<SearchResult[]>(`/search?q=${encodeURIComponent(q)}`)); }
    catch (err) { toast((err as Error).message, "alerte"); setResults([]); }
    setLoading(false);
  };

  const analyze = () => {
    go("chat");
    send(`Fais une recherche web approfondie et une synthèse claire, avec sources, sur : ${q}`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <Panel title="Web Intelligence" icon={<Globe size={14} />} className="!flex-none">
        <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
          <input className="input flex-1" placeholder="Que voulez-vous savoir, Monsieur ?" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Recherche" />
          <div className="flex gap-2">
            <button className="btn flex-1" disabled={!q.trim() || loading}>{loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} Rechercher</button>
            <button type="button" className="btn btn-amber flex-1" disabled={!q.trim()} onClick={analyze}><Sparkles size={16} /> Analyse IA</button>
          </div>
        </form>
        <p className="mt-2 text-xs text-frost/45">« Rechercher » interroge directement le web (DuckDuckGo, Wikipédia, ou Tavily si configuré). « Analyse IA » demande à JARVIS une synthèse sourcée.</p>
      </Panel>
      <Panel title={results ? `Résultats · ${results.length}` : "Résultats"} className="flex-1">
        <div className="scroll-thin h-full overflow-y-auto">
          {!results ? <Empty>Lancez une recherche pour afficher les résultats.</Empty> :
            !results.length ? <Empty>Aucun résultat direct. Essayez « Analyse IA » pour une recherche plus poussée.</Empty> : (
            <ul className="space-y-2">
              {results.map((r, i) => (
                <li key={i} className="rounded-xl border border-accent/15 p-3 hover:border-accent/40">
                  <a href={r.url} target="_blank" rel="noreferrer noopener" className="flex items-start justify-between gap-2 font-semibold text-accent hover:underline">
                    {r.title} <ExternalLink size={14} className="mt-1 shrink-0" />
                  </a>
                  <p className="mt-1 text-sm text-frost/70">{r.snippet}</p>
                  <p className="mt-1 text-[11px] text-frost/40">{r.source} · {r.url && new URL(r.url).hostname}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
