"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/reduced-motion";
import { SEV_COLOR, SEV_LABEL, type Severity } from "@/lib/data";
import { EASE } from "../motion";

export function SevChip({ sev, compact = false }: { sev: Severity; compact?: boolean }) {
  const c = SEV_COLOR[sev];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] font-medium ${compact ? "px-1.5 py-[2px] text-[10.5px]" : "px-2 py-[3px] text-[11px]"}`}
      style={{ color: "#E8EEF6", background: `${c}1F`, boxShadow: `inset 0 0 0 1px ${c}4D` }}
    >
      <span className="size-1.5 rounded-[2px]" style={{ background: c, boxShadow: `0 0 6px ${c}` }} />
      {SEV_LABEL[sev]}
    </span>
  );
}


/** View header: eyebrow with live dot, headline arriving word by word, subline, actions. */
export function ViewHeader({ eyebrow, title, sub, delay, actions, live = true }: { eyebrow: string; title: string; sub: string; delay: number; actions?: React.ReactNode; live?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <motion.p
          initial={reduce ? false : { opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay, ease: EASE }}
          className="label-caps flex items-center gap-2 text-[10.5px] text-secure"
        >
          {live ? <span className="live-dot size-1.5 rounded-full bg-secure text-secure" /> : null}
          {eyebrow}
        </motion.p>
        <h1 className="mt-1 text-[21px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[22px]" aria-label={title}>
          {title.split(" ").map((w, i, arr) => (
            <span key={`${w}-${i}`} aria-hidden>
              <motion.span
                className="inline-block"
                initial={reduce ? false : { opacity: 0, y: 7, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
                transition={{ duration: 0.55, delay: delay + 0.05 + i * 0.05, ease: EASE }}
              >
                {w}
              </motion.span>
              {i < arr.length - 1 ? " " : null}
            </span>
          ))}
        </h1>
        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: delay + 0.25 }}
          className="mt-0.5 text-[12.5px] text-mute"
        >
          {sub}
        </motion.p>
      </div>
      {actions ? (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: delay + 0.2, ease: EASE }}
          className="flex flex-wrap items-center gap-2"
        >
          {actions}
        </motion.div>
      ) : null}
    </div>
  );
}

/** Small ghost button. */
export function GhostButton({ children, onClick, label, active = false }: { children: React.ReactNode; onClick?: () => void; label: string; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`focus-ring chip flex items-center gap-1.5 rounded-[9px] px-2.5 py-[7px] text-[12px] font-medium transition-[color,background-color,transform] active:scale-[0.97] ${active ? "text-ink bg-white/[0.07]" : "text-mute hover:text-ink hover:bg-white/[0.05]"}`}
    >
      {children}
    </button>
  );
}
