import { motion } from "framer-motion";
import type { JarvisState } from "../lib/types";

const STATE_LABEL: Record<JarvisState, string> = {
  idle: "EN VEILLE", listening: "ÉCOUTE", thinking: "ANALYSE", speaking: "RÉPONSE",
};

/**
 * Le cœur de J.A.R.V.I.S. : anneaux concentriques animés.
 * Chaque état (veille, écoute, réflexion, parole) a sa propre animation.
 */
export function Core({ state, levels, size = 360, onClick }: { state: JarvisState; levels: number[]; size?: number; onClick?: () => void }) {
  const amber = state === "thinking";
  const color = amber ? "#FF9D35" : "var(--accent)";
  const speed = state === "thinking" ? 0.35 : state === "listening" ? 0.6 : state === "speaking" ? 0.5 : 1;
  const C = 200; // centre du viewBox 400x400
  const avg = levels.reduce((a, b) => a + b, 0) / (levels.length || 1);

  const ring = (r: number, dash: string, dur: number, dir = 1, width = 1.5, opacity = 0.7) => (
    <motion.circle
      cx={C} cy={C} r={r} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} opacity={opacity}
      style={{ originX: 0.5, originY: 0.5 }}
      animate={{ rotate: 360 * dir }}
      transition={{ duration: dur * speed, repeat: Infinity, ease: "linear" }}
    />
  );

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={onClick ? "Activer l'écoute vocale" : "État de JARVIS"}
      className="relative grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      style={{ width: size, height: size, cursor: onClick ? "pointer" : "default" }}
    >
      {/* halo */}
      <motion.div
        className="absolute inset-[18%] rounded-full blur-3xl"
        style={{ background: color }}
        animate={{
          opacity: state === "idle" ? [0.12, 0.2, 0.12] : state === "speaking" ? [0.25, 0.45, 0.25] : [0.2, 0.32, 0.2],
          scale: state === "listening" ? 1 + avg * 0.35 : [1, 1.06, 1],
        }}
        transition={{ duration: state === "speaking" ? 0.6 : 3, repeat: Infinity, ease: "easeInOut" }}
      />

      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <radialGradient id="coreGrad">
            <stop offset="0%" stopColor="#EAF7FF" stopOpacity="1" />
            <stop offset="35%" stopColor={amber ? "#FF9D35" : "var(--accent)"} stopOpacity="0.9" />
            <stop offset="100%" stopColor={amber ? "#FF6A00" : "var(--accent-2)"} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* graduations extérieures */}
        <motion.g style={{ originX: 0.5, originY: 0.5 }} animate={{ rotate: -360 }} transition={{ duration: 120 * speed, repeat: Infinity, ease: "linear" }}>
          {Array.from({ length: 72 }, (_, i) => {
            const a = (i / 72) * Math.PI * 2;
            const long = i % 6 === 0;
            const r1 = 192, r2 = long ? 180 : 186;
            return <line key={i} x1={C + Math.cos(a) * r1} y1={C + Math.sin(a) * r1} x2={C + Math.cos(a) * r2} y2={C + Math.sin(a) * r2} stroke={color} strokeWidth={long ? 2 : 1} opacity={long ? 0.8 : 0.35} />;
          })}
        </motion.g>

        {ring(170, "2 6", 40, 1, 1, 0.5)}
        {ring(155, "80 20 10 20", 26, -1, 2, 0.75)}
        {ring(138, "4 4", 60, 1, 1, 0.4)}
        {ring(122, "160 40 30 40", 14, 1, 3, 0.85)}
        {ring(104, "1 10", 20, -1, 2, 0.6)}

        {/* visualisation audio radiale (écoute) */}
        {levels.map((l, i) => {
          const a = (i / levels.length) * Math.PI * 2 - Math.PI / 2;
          const r1 = 176, r2 = 176 + 6 + l * 34;
          return (
            <line key={i} x1={C + Math.cos(a) * r1} y1={C + Math.sin(a) * r1} x2={C + Math.cos(a) * r2} y2={C + Math.sin(a) * r2}
              stroke={color} strokeWidth={3} strokeLinecap="round" opacity={state === "listening" ? 0.25 + l * 0.75 : 0} />
          );
        })}

        {/* ondes de parole */}
        {state === "speaking" && [0, 1, 2].map((i) => (
          <motion.circle key={i} cx={C} cy={C} r={90} fill="none" stroke={color} strokeWidth={2}
            initial={{ r: 80, opacity: 0.7 }} animate={{ r: 185, opacity: 0 }}
            transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: "easeOut" }} />
        ))}

        {/* arc de réflexion */}
        {state === "thinking" && (
          <motion.circle cx={C} cy={C} r={88} fill="none" stroke="#FF9D35" strokeWidth={4} strokeLinecap="round"
            strokeDasharray="120 433" style={{ originX: 0.5, originY: 0.5 }}
            animate={{ rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }} />
        )}

        {/* noyau */}
        <motion.circle cx={C} cy={C} r={74} fill="url(#coreGrad)"
          animate={{ r: state === "listening" ? 70 + avg * 22 : state === "speaking" ? [72, 80, 72] : [72, 76, 72] }}
          transition={{ duration: state === "speaking" ? 0.45 : 2.6, repeat: state === "listening" ? 0 : Infinity, ease: "easeInOut" }} />
        <circle cx={C} cy={C} r={60} fill="none" stroke="#EAF7FF" strokeOpacity={0.35} />
        {/* triangle central façon réacteur */}
        <motion.path d={`M${C} ${C - 34} L${C + 30} ${C + 18} L${C - 30} ${C + 18} Z`} fill="none" stroke="#EAF7FF" strokeWidth={2} strokeOpacity={0.6}
          style={{ originX: 0.5, originY: 0.5 }} animate={{ rotate: state === "thinking" ? 360 : 0 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} />
      </svg>

      {size >= 160 && <div className="pointer-events-none absolute inset-x-0 -bottom-5 z-10 text-center">
        <motion.div key={state} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="label" style={{ color: amber ? "#FF9D35" : undefined }}>
          {STATE_LABEL[state]}
        </motion.div>
      </div>}
    </button>
  );
}
