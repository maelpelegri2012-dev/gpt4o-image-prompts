import { motion } from "framer-motion";
import { Bell, History, ListTodo } from "lucide-react";
import { useJarvis, GREETING } from "../hooks/useJarvis";
import { Core } from "../components/Core";
import { Panel, Empty } from "../components/Panel";
import { Composer } from "../components/Chat";
import { NotificationList, ConversationList, formatDue } from "./shared";
import type { ModuleId } from "../components/Nav";

export function Home({ go }: { go: (m: ModuleId) => void }) {
  const { state, levels, listen, messages, interim, notifications, tasks } = useJarvis();
  const lastReply = [...messages].reverse().find((m) => m.role === "assistant" && m.content);
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const open = tasks.filter((t) => !t.done).slice(0, 5);

  return (
    <div className="grid min-h-0 grid-cols-1 gap-4 md:h-full md:overflow-y-auto lg:overflow-visible lg:grid-cols-[minmax(240px,1fr)_minmax(380px,1.6fr)_minmax(240px,1fr)]">
      <div className="order-2 flex min-h-0 flex-col gap-4 lg:order-1">
        <Panel title="Notifications" icon={<Bell size={14} />} className="lg:max-h-[50%]" delay={0.1}>
          <div className="scroll-thin max-h-72 overflow-y-auto lg:h-full lg:max-h-none"><NotificationList items={notifications} limit={6} /></div>
        </Panel>
        <Panel title="Priorités" icon={<ListTodo size={14} />} className="flex-1" delay={0.2}
          actions={<button className="text-xs text-accent hover:underline" onClick={() => go("tasks")}>Tout voir</button>}>
          {open.length ? (
            <ul className="space-y-2">
              {open.map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-sm">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${t.priority === "haute" ? "bg-amber" : "bg-accent"}`} />
                  <span className="flex-1 truncate">{t.title}</span>
                  {t.due && <span className="shrink-0 text-[11px] text-frost/45">{formatDue(t.due)}</span>}
                </li>
              ))}
            </ul>
          ) : <Empty>Aucune tâche en attente.</Empty>}
        </Panel>
      </div>

      <section className="order-1 flex min-h-0 flex-col items-center justify-center gap-4 lg:order-2">
        <Core state={state} levels={levels} size={Math.min(380, window.innerWidth - 64, window.innerHeight * 0.42)} onClick={listen} />
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-center">
          <h1 className="font-display text-3xl font-black tracking-[0.4em] text-frost glow sm:text-4xl">J.A.R.V.I.S.</h1>
          <p className="mt-1 text-[11px] tracking-[0.35em] text-accent/80">JUST A RATHER VERY INTELLIGENT SYSTEM</p>
        </motion.div>
        <div className="glass min-h-[72px] w-full max-w-xl rounded-2xl px-5 py-3 text-center" aria-live="polite">
          {state === "listening" ? (
            <p className="text-lg text-amber">{interim || "Je vous écoute, Monsieur…"}</p>
          ) : lastReply ? (
            <>
              {lastUser && <p className="truncate text-xs text-frost/45">« {lastUser.content} »</p>}
              <p className="line-clamp-3 text-[15px]">{lastReply.content}</p>
            </>
          ) : (
            <p className="font-display text-sm tracking-[0.12em] text-accent glow">{GREETING}</p>
          )}
        </div>
        <div className="w-full max-w-xl"><Composer /></div>
      </section>

      <div className="order-3 flex min-h-0 flex-col">
        <Panel title="Historique" icon={<History size={14} />} className="flex-1" delay={0.3}
          actions={<button className="text-xs text-accent hover:underline" onClick={() => go("chat")}>Ouvrir le chat</button>}>
          <div className="scroll-thin max-h-72 overflow-y-auto lg:h-full lg:max-h-none"><ConversationList limit={10} onOpen={() => go("chat")} /></div>
        </Panel>
      </div>
    </div>
  );
}
