"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { useReducedMotion } from "@/lib/reduced-motion";

const REVEAL = [0.65, 0, 0.35, 1] as const;

type PanelProps = Omit<HTMLMotionProps<"section">, "children"> & {
  delay?: number;
  hud?: boolean;
  beam?: boolean;
  /** beam colour as "r g b" */
  beamColor?: string;
  children?: React.ReactNode;
};

/**
 * Armored panel. Entrance = the "sweep": a scanning beam travels down the panel and the content is revealed
 * behind it (clip-path), then the clip is removed so shadows stay intact.
 */
export function Panel({ delay = 0, hud = false, beam = true, beamColor = "61 219 181", className = "", children, ...rest }: PanelProps) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, clipPath: "inset(0% 0% 100% 0% round 12px)" }}
      animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0% round 12px)", transitionEnd: { clipPath: "none" } }}
      transition={{ duration: 0.6, delay, ease: REVEAL, opacity: { duration: 0.2, delay } }}
      className={`panel ${hud ? "hud" : ""} ${className}`}
      {...rest}
    >
      {beam && !reduce ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[3]"
          initial={{ y: "-100%", opacity: 1 }}
          animate={{ y: "0%", opacity: [1, 1, 0] }}
          transition={{ y: { duration: 0.72, delay, ease: REVEAL }, opacity: { duration: 0.95, delay, times: [0, 0.74, 1] } }}
        >
          <span className="absolute inset-x-0 bottom-0 h-14" style={{ background: `linear-gradient(180deg, transparent, rgb(${beamColor} / 0.1))` }} />
          <span className="absolute inset-x-0 bottom-0 h-[2px]" style={{ background: `rgb(${beamColor})`, boxShadow: `0 0 16px 3px rgb(${beamColor} / 0.6)` }} />
        </motion.span>
      ) : null}
      {children}
    </motion.section>
  );
}

/** Panel title row: uppercase eyebrow + title on the left, controls on the right. */
export function PanelHead({ eyebrow, title, sub, right, className = "" }: { eyebrow?: string; title: string; sub?: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <div className={`relative flex items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        {eyebrow ? <p className="label-caps text-[10px] text-mute">{eyebrow}</p> : null}
        <h2 className={`truncate text-[14px] font-semibold tracking-[-0.01em] text-ink ${eyebrow ? "mt-0.5" : ""}`}>{title}</h2>
        {sub ? <p className="mt-0.5 truncate text-[11.5px] text-mute">{sub}</p> : null}
      </div>
      {right ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </div>
  );
}
