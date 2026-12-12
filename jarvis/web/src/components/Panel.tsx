import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function Panel({ title, icon, actions, children, className = "", delay = 0 }: {
  title?: string; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] }}
      className={`glass hud-corners flex min-h-0 flex-col rounded-2xl ${className}`}
    >
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-3">
          <div className="flex items-center gap-2 text-accent">
            {icon}
            <h2 className="label">{title}</h2>
          </div>
          {actions}
        </header>
      )}
      <div className="min-h-0 flex-1 p-4">{children}</div>
    </motion.section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-frost/45">{children}</p>;
}
