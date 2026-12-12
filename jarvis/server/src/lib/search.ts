import { config } from "../config.js";

export interface SearchResult { title: string; url: string; snippet: string; source: string }

const decode = (t: string) =>
  t.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const UA = { "User-Agent": "JARVIS-personal-assistant/1.0" };

async function tavily(q: string): Promise<SearchResult[]> {
  const r = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.tavilyApiKey}` },
    body: JSON.stringify({ query: q, max_results: 6 }),
  });
  if (!r.ok) throw new Error(`Tavily ${r.status}`);
  const j = (await r.json()) as { results: { title: string; url: string; content: string }[] };
  return j.results.map((x) => ({ title: x.title, url: x.url, snippet: x.content, source: "Tavily" }));
}

async function wikipedia(q: string): Promise<SearchResult[]> {
  const u = new URL("https://fr.wikipedia.org/w/api.php");
  u.search = new URLSearchParams({ action: "query", list: "search", srsearch: q, format: "json", srlimit: "5", utf8: "1" }).toString();
  const r = await fetch(u, { headers: UA });
  if (!r.ok) throw new Error(`Wikipedia ${r.status}`);
  const j = (await r.json()) as { query?: { search: { title: string; snippet: string }[] } };
  return (j.query?.search ?? []).map((s) => ({
    title: s.title,
    url: `https://fr.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`,
    snippet: decode(s.snippet),
    source: "Wikipédia",
  }));
}

async function duckduckgo(q: string): Promise<SearchResult[]> {
  const u = new URL("https://api.duckduckgo.com/");
  u.search = new URLSearchParams({ q, format: "json", no_html: "1", skip_disambig: "1", kl: "fr-fr" }).toString();
  const r = await fetch(u, { headers: UA });
  if (!r.ok) throw new Error(`DuckDuckGo ${r.status}`);
  const j = (await r.json()) as { AbstractText?: string; AbstractURL?: string; Heading?: string; RelatedTopics?: { Text?: string; FirstURL?: string }[] };
  const out: SearchResult[] = [];
  if (j.AbstractText) out.push({ title: j.Heading ?? q, url: j.AbstractURL ?? "", snippet: j.AbstractText, source: "DuckDuckGo" });
  for (const t of j.RelatedTopics ?? []) {
    if (t.Text && t.FirstURL) out.push({ title: t.Text.split(" - ")[0], url: t.FirstURL, snippet: t.Text, source: "DuckDuckGo" });
    if (out.length >= 5) break;
  }
  return out;
}

/** Recherche web sans clé (Wikipédia + DuckDuckGo), ou Tavily si TAVILY_API_KEY est défini. */
export async function webSearch(q: string): Promise<SearchResult[]> {
  if (config.tavilyApiKey) {
    try { return await tavily(q); } catch { /* repli ci-dessous */ }
  }
  const settled = await Promise.allSettled([duckduckgo(q), wikipedia(q)]);
  const results = settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
  if (!results.length && settled.every((s) => s.status === "rejected")) throw new Error("Aucun moteur de recherche n'a répondu.");
  return results.slice(0, 8);
}
