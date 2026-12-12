import { useEffect, useState } from "react";
import { Bell, Wifi, WifiOff } from "lucide-react";
import { useJarvis } from "../hooks/useJarvis";

export function Clock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <div className="text-right leading-tight">
      <div className="font-display text-xl tracking-[0.15em] text-frost glow tabular-nums sm:text-2xl">
        {now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
        <span className="text-sm text-accent">:{String(now.getSeconds()).padStart(2, "0")}</span>
      </div>
      <div className="hidden text-xs uppercase tracking-[0.2em] text-frost/60 sm:block">
        {now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
      </div>
    </div>
  );
}

export function TopBar({ onNotifications }: { onNotifications: () => void }) {
  const { online, system, notifications, state } = useJarvis();
  const active = system?.providers.find((p) => p.id === system.active);
  const aiReady = online && active?.configured && active.reachable !== false;
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="relative z-10 flex items-center justify-between gap-4 px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="relative hidden h-10 w-10 place-items-center sm:grid">
          <div className={`absolute inset-0 rounded-full border border-accent ${state !== "idle" ? "animate-spin" : ""}`} style={{ borderStyle: "dashed", animationDuration: "3s" }} />
          <div className="h-4 w-4 rounded-full bg-accent glow-box" />
        </div>
        <div>
          <div className="font-display text-base font-bold tracking-[0.25em] text-frost glow sm:text-lg sm:tracking-[0.35em]">J.A.R.V.I.S.</div>
          <div className="hidden text-[10px] tracking-[0.25em] text-frost/50 sm:block">JUST A RATHER VERY INTELLIGENT SYSTEM</div>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-6">
        <div
          className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs tracking-widest sm:flex ${aiReady ? "border-accent/40 text-accent" : "border-amber/50 text-amber"}`}
          title={!online ? "Serveur injoignable" : !active?.configured ? active?.setupHint : active?.label}
        >
          {aiReady ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span className={`h-2 w-2 rounded-full ${aiReady ? "bg-accent animate-pulse" : "bg-amber"}`} />
          {!online ? "HORS LIGNE" : aiReady ? `IA · ${active?.label.toUpperCase()}` : "IA NON CONFIGURÉE"}
        </div>
        <button className="btn btn-ghost relative !p-2" onClick={onNotifications} aria-label={`Notifications (${unread} non lues)`}>
          <Bell size={20} />
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[11px] font-bold text-ink">{unread}</span>}
        </button>
        <Clock />
      </div>
    </header>
  );
}
