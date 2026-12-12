import { motion } from "framer-motion";
import { Brain, Cpu, Globe, Home, ListTodo, MessageSquare, Mic, Settings, Zap } from "lucide-react";

export type ModuleId = "home" | "chat" | "memory" | "tasks" | "web" | "voice" | "command" | "system" | "settings";

export const MODULES: { id: ModuleId; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Accueil", icon: Home },
  { id: "chat", label: "AI Chat", icon: MessageSquare },
  { id: "voice", label: "Voice", icon: Mic },
  { id: "tasks", label: "Tasks", icon: ListTodo },
  { id: "memory", label: "Memory", icon: Brain },
  { id: "web", label: "Web Intel", icon: Globe },
  { id: "command", label: "Command", icon: Zap },
  { id: "system", label: "System", icon: Cpu },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Nav({ active, onChange }: { active: ModuleId; onChange: (m: ModuleId) => void }) {
  return (
    <>
      {/* Rail vertical (ordinateur) */}
      <nav className="relative z-10 hidden w-20 shrink-0 flex-col items-center gap-1 py-4 md:flex" aria-label="Modules">
        {MODULES.map((m) => {
          const Icon = m.icon;
          const on = m.id === active;
          return (
            <button key={m.id} onClick={() => onChange(m.id)} aria-current={on ? "page" : undefined}
              className={`group relative flex w-16 flex-col items-center gap-1 rounded-xl py-2.5 transition-colors ${on ? "text-accent" : "text-frost/55 hover:text-frost"}`}>
              {on && <motion.span layoutId="nav-on" className="absolute inset-0 rounded-xl border border-accent/40 bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] glow-box" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <Icon size={20} className="relative" />
              <span className="relative font-display text-[8px] tracking-[0.15em] uppercase">{m.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Barre inférieure défilante (mobile) */}
      <nav className="glass fixed inset-x-2 bottom-[max(env(safe-area-inset-bottom),8px)] z-30 flex gap-1 overflow-x-auto rounded-2xl p-1.5 md:hidden scroll-thin" aria-label="Modules">
        {MODULES.map((m) => {
          const Icon = m.icon;
          const on = m.id === active;
          return (
            <button key={m.id} onClick={() => onChange(m.id)} aria-current={on ? "page" : undefined}
              className={`relative flex min-w-[64px] flex-1 flex-col items-center gap-0.5 rounded-xl py-2 ${on ? "text-accent" : "text-frost/55"}`}>
              {on && <motion.span layoutId="nav-on-m" className="absolute inset-0 rounded-xl bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]" />}
              <Icon size={18} className="relative" />
              <span className="relative font-display text-[8px] tracking-wider uppercase">{m.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
