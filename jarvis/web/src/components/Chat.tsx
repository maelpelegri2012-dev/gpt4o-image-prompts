import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Mic, MicOff, Send, Square, Volume2, Wrench } from "lucide-react";
import { useJarvis, GREETING } from "../hooks/useJarvis";
import type { ChatMessage } from "../lib/types";

const TOOL_LABEL: Record<string, string> = {
  add_task: "Création de tâche", list_tasks: "Lecture des tâches", complete_task: "Tâche terminée",
  remember: "Mémorisation", web_search: "Recherche web", get_datetime: "Horloge",
  request_task_deletion: "Demande de confirmation", request_memory_deletion: "Demande de confirmation",
};

/** Rendu léger : paragraphes, listes, gras et liens (sans HTML injecté). */
function RichText({ text }: { text: string }) {
  const inline = (s: string, k: string) =>
    s.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={`${k}${i}`} className="text-frost">{part.slice(2, -2)}</strong> :
      /^https?:\/\//.test(part) ? <a key={`${k}${i}`} href={part} target="_blank" rel="noreferrer noopener" className="text-accent underline underline-offset-2 break-all">{new URL(part).hostname}</a> :
      part,
    );
  return (
    <>
      {text.split(/\n{2,}/).map((block, b) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*([-*•]|\d+\.)\s/.test(l))) {
          return <ul key={b} className="my-1 list-disc space-y-0.5 pl-5">{lines.map((l, i) => <li key={i}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s/, ""), `${b}-${i}`)}</li>)}</ul>;
        }
        return <p key={b} className="my-1 whitespace-pre-wrap">{inline(block.replace(/^#+\s*/gm, ""), `${b}`)}</p>;
      })}
    </>
  );
}

function Bubble({ m, last }: { m: ChatMessage; last: boolean }) {
  const { state, speak } = useJarvis();
  const mine = m.role === "user";
  const tools = (m.tools ?? []).filter((t) => t.phase === "start");
  const streaming = last && !mine && state === "thinking";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`group max-w-[88%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed sm:max-w-[78%] ${
        mine ? "rounded-br-sm border border-holo/40 bg-holo/15"
        : m.error ? "rounded-bl-sm border border-amber/50 bg-amber/10 text-amber"
        : "rounded-bl-sm border border-accent/20 bg-night/70"}`}>
        {!mine && <div className="label mb-1 !text-[9px]">JARVIS</div>}
        {tools.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            {tools.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1 rounded-full border border-amber/40 bg-amber/10 px-2 py-0.5 text-[11px] text-amber">
                <Wrench size={11} /> {TOOL_LABEL[t.name] ?? t.name}
              </span>
            ))}
          </div>
        )}
        {m.content ? <RichText text={m.content} /> : streaming && (
          <span className="inline-flex items-center gap-2 text-frost/60"><Loader2 size={14} className="animate-spin" /> Analyse en cours…</span>
        )}
        {streaming && m.content && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-accent" />}
        {!mine && !m.error && m.content && !streaming && (
          <button onClick={() => speak(m.content)} className="mt-1 hidden items-center gap-1 text-xs text-frost/45 hover:text-accent group-hover:inline-flex" aria-label="Lire à voix haute">
            <Volume2 size={12} /> Écouter
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function MicButton({ big = false }: { big?: boolean }) {
  const { listen, state } = useJarvis();
  const on = state === "listening";
  return (
    <button type="button" onClick={listen} aria-pressed={on} aria-label={on ? "Arrêter l'écoute" : "Parler à JARVIS"}
      className={`relative grid shrink-0 place-items-center rounded-full border transition-all ${big ? "h-16 w-16" : "h-11 w-11"} ${
        on ? "border-amber bg-amber/20 text-amber shadow-[0_0_24px_rgba(255,157,53,.5)]" : "border-accent/50 bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-accent hover:glow-box"}`}>
      {on && <span className="absolute inset-0 animate-ping rounded-full border border-amber/60" />}
      {on ? <MicOff size={big ? 26 : 18} /> : <Mic size={big ? 26 : 18} />}
    </button>
  );
}

export function Composer({ autoFocus = false }: { autoFocus?: boolean }) {
  const { send, state, stopAll, interim } = useJarvis();
  const [text, setText] = useState("");
  const busy = state === "thinking" || state === "speaking";
  const submit = (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return; send(text); setText(""); };
  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <MicButton />
      <div className="relative flex-1">
        <textarea
          value={state === "listening" ? interim : text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(e); } }}
          rows={1} autoFocus={autoFocus} readOnly={state === "listening"}
          placeholder={state === "listening" ? "Je vous écoute…" : "Parlez à JARVIS…"}
          className="input max-h-40 min-h-11 resize-none !pr-3" aria-label="Message"
        />
      </div>
      {busy ? (
        <button type="button" onClick={stopAll} className="btn btn-amber h-11 !px-3" aria-label="Interrompre"><Square size={16} /></button>
      ) : (
        <button type="submit" disabled={!text.trim()} className="btn h-11 !px-3" aria-label="Envoyer"><Send size={16} /></button>
      )}
    </form>
  );
}

export function ChatView({ compact = false }: { compact?: boolean }) {
  const { messages } = useJarvis();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto pr-1" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="grid h-full place-items-center py-8 text-center">
            <div>
              <p className="font-display text-sm tracking-[0.2em] text-accent glow">{GREETING}</p>
              {!compact && <p className="mt-3 text-sm text-frost/50">Essayez : « Rappelle-moi d'appeler Pepper demain à 9h », « Quelles sont les dernières actualités sur l'IA ? »</p>}
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {messages.map((m, i) => <Bubble key={`${i}-${m.at}`} m={m} last={i === messages.length - 1} />)}
        </AnimatePresence>
        <div ref={end} />
      </div>
      <Composer />
    </div>
  );
}
