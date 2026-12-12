import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { JarvisProvider, useJarvis } from "./hooks/useJarvis";
import { Background } from "./components/Background";
import { TopBar } from "./components/TopBar";
import { Nav, MODULES, type ModuleId } from "./components/Nav";
import { Toasts, ConfirmDialog, TokenGate } from "./components/Overlays";
import { NotificationsDrawer } from "./components/NotificationsDrawer";
import { Home } from "./modules/Home";
import { ChatModule } from "./modules/ChatModule";
import { Tasks } from "./modules/Tasks";
import { Memory } from "./modules/Memory";
import { Web } from "./modules/Web";
import { Voice } from "./modules/Voice";
import { Command } from "./modules/Command";
import { System } from "./modules/System";
import { Settings } from "./modules/Settings";

function Boot({ onDone }: { onDone: () => void }) {
  const lines = ["INITIALISATION DU NOYAU…", "CONNEXION AUX MODULES…", "CALIBRAGE VOCAL…", "SYSTÈMES EN LIGNE."];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (i >= lines.length) { const t = setTimeout(onDone, 350); return () => clearTimeout(t); }
    const t = setTimeout(() => setI(i + 1), 320);
    return () => clearTimeout(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <motion.div className="fixed inset-0 z-[100] grid place-items-center bg-ink" exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.6 }}>
      <div className="text-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }}
          className="mx-auto mb-6 h-24 w-24 rounded-full border-2 border-dashed border-accent glow-box" style={{ animation: "spin 3s linear infinite" }} />
        <div className="font-display text-2xl font-black tracking-[0.5em] text-frost glow">J.A.R.V.I.S.</div>
        <div className="mt-4 h-24 font-mono text-xs text-accent/80">
          {lines.slice(0, i).map((l) => <motion.div key={l} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>{`> ${l}`}</motion.div>)}
        </div>
      </div>
    </motion.div>
  );
}

function Shell() {
  const { prefs } = useJarvis();
  const [module, setModule] = useState<ModuleId>(() => (location.hash.slice(1) as ModuleId) || "home");
  const [booting, setBooting] = useState(() => !sessionStorage.getItem("jarvis.booted"));
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => { history.replaceState(null, "", `#${module}`); }, [module]);
  useEffect(() => {
    const onHash = () => { const m = location.hash.slice(1) as ModuleId; if (MODULES.some((x) => x.id === m)) setModule(m); };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  const view = {
    home: <Home go={setModule} />, chat: <ChatModule />, memory: <Memory />, tasks: <Tasks />,
    web: <Web go={setModule} />, voice: <Voice />, command: <Command go={setModule} />, system: <System />, settings: <Settings />,
  }[module];

  return (
    <div className="relative flex h-dvh flex-col">
      <Background particles={prefs.particles} />
      <TopBar onNotifications={() => setNotifOpen(true)} />
      <div className="relative z-10 flex min-h-0 flex-1">
        <Nav active={module} onChange={setModule} />
        <main className="min-h-0 flex-1 overflow-y-auto px-3 pb-28 pt-2 sm:px-5 md:overflow-hidden md:pb-5 md:pl-0">
          <AnimatePresence mode="wait">
            <motion.div key={module} className="md:h-full"
              initial={{ opacity: 0, y: 10, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(6px)" }} transition={{ duration: 0.28 }}>
              {view}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
      <Toasts />
      <ConfirmDialog />
      <TokenGate />
      <AnimatePresence>{booting && <Boot onDone={() => { sessionStorage.setItem("jarvis.booted", "1"); setBooting(false); }} />}</AnimatePresence>
    </div>
  );
}

export function App() {
  return <JarvisProvider><Shell /></JarvisProvider>;
}
