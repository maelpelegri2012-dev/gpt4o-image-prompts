import { AlertTriangle, CheckCircle2, Info, MessageSquare, Trash2 } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";
import { Empty } from "../components/Panel";
import type { Notification } from "../lib/types";

export function ago(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  if (s < 60) return "à l'instant";
  if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  return rtf.format(-Math.round(s / 86400), "day");
}

export function formatDue(due?: string) {
  if (!due) return "";
  const d = new Date(due);
  if (Number.isNaN(d.getTime())) return due;
  return due.includes("T")
    ? d.toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
}

const ICON = { info: Info, "succès": CheckCircle2, alerte: AlertTriangle };

export function NotificationList({ items, limit }: { items: Notification[]; limit?: number }) {
  const list = limit ? items.slice(0, limit) : items;
  if (!list.length) return <Empty>Aucune notification. Tout est calme, Monsieur.</Empty>;
  return (
    <ul className="space-y-2">
      {list.map((n) => {
        const Icon = ICON[n.level];
        return (
          <li key={n.id} className={`flex gap-3 rounded-xl border px-3 py-2 ${n.read ? "border-white/5" : "border-accent/25 bg-[color-mix(in_srgb,var(--accent)_6%,transparent)]"}`}>
            <Icon size={16} className={`mt-0.5 shrink-0 ${n.level === "alerte" ? "text-amber" : "text-accent"}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{n.title}</span>
                <span className="shrink-0 text-[11px] text-frost/40">{ago(n.at)}</span>
              </div>
              {n.body && <p className="truncate text-sm text-frost/60">{n.body}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ConversationList({ onOpen, limit }: { onOpen?: () => void; limit?: number }) {
  const { conversations, conversationId, openConversation, deleteConversation, confirm } = useJarvis();
  const list = limit ? conversations.slice(0, limit) : conversations;
  if (!list.length) return <Empty>Aucune conversation pour l'instant.</Empty>;
  return (
    <ul className="space-y-1.5">
      {list.map((c) => (
        <li key={c.id} className={`group flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${c.id === conversationId ? "border-accent/50 bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]" : "border-white/5 hover:border-accent/30"}`}>
          <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={async () => { await openConversation(c.id); onOpen?.(); }}>
            <MessageSquare size={14} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{c.title}</span>
              <span className="text-[11px] text-frost/40">{ago(c.updatedAt)} · {c.count} messages</span>
            </span>
          </button>
          <button aria-label="Supprimer la conversation" className="text-frost/30 opacity-100 hover:text-amber sm:opacity-0 sm:group-hover:opacity-100"
            onClick={() => confirm({ label: `Supprimer la conversation « ${c.title} » ?`, run: () => deleteConversation(c.id) })}>
            <Trash2 size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}
