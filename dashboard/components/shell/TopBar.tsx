"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useReducedMotion } from "@/lib/reduced-motion";
import { Boxes, ClipboardCheck, Radar, Siren, type LucideIcon } from "lucide-react";
import { SEV_FILTERS, VIEWS, localTime, type SevFilter, type ViewName } from "@/lib/data";
import { EASE } from "../motion";
import { LogoMark } from "./Logo";

export const VIEW_ICONS: Record<ViewName, LucideIcon> = { Threats: Radar, Incidents: Siren, Assets: Boxes, Compliance: ClipboardCheck };
type Tone = "red" | "amber";
const TONE: Record<Tone, { fg: string; bg: string; ring: string }> = {
  red: { fg: "#FF9CAE", bg: "rgba(255,59,92,0.14)", ring: "rgba(255,59,92,0.38)" },
  amber: { fg: "#FFD27A", bg: "rgba(255,176,32,0.12)", ring: "rgba(255,176,32,0.34)" },
};

type Props = {
  view: ViewName;
  onView: (v: ViewName) => void;
  sev: SevFilter;
  onSev: (s: SevFilter) => void;
  counts: Record<ViewName, number | undefined>;
  refreshedAt?: string;
  live: boolean;
};

export function TopBar({ view, onView, sev, onSev, counts, refreshedAt, live }: Props) {
  const reduce = useReducedMotion();
  const badge: Record<ViewName, { tone: Tone; title: string; live?: boolean }> = {
    Threats: { tone: "red", title: "Alertas nas últimas 24 horas", live: true },
    Incidents: { tone: "red", title: "Regras de nível 10+ nas últimas 24 horas" },
    Assets: { tone: "amber", title: "Agentes que reportaram nas últimas 24 horas" },
    Compliance: { tone: "amber", title: "Políticas SCA com avaliação" },
  };
  return (
    <motion.header
      initial={reduce ? false : { opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.05, ease: EASE }}
      className="relative z-20 flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-white/[0.06] bg-[linear-gradient(180deg,rgba(13,18,25,0.92),rgba(8,11,16,0.88))] px-4 pt-3 shadow-[0_18px_40px_-28px_rgba(0,0,0,0.9)] lg:h-[60px] lg:flex-nowrap lg:gap-x-4 lg:px-5 lg:pt-0"
    >
      {/* brand */}
      <div className="order-1 flex min-w-0 items-center gap-2.5 lg:w-[224px] lg:shrink-0">
        <LogoMark />
        <div className="min-w-0 leading-none">
          <p className="font-display text-[18px] font-semibold uppercase tracking-[0.2em] text-ink">Santry SOC</p>
          <p className="mt-1 truncate text-[10.5px] text-mute">
            Central de operações
          </p>
        </div>
      </div>

      <div className="order-2 ml-auto flex items-center gap-3 lg:order-4 lg:ml-0">
        {refreshedAt && <span className="hidden font-mono text-[11px] text-mute sm:block" title="Última consulta · Dublin">{localTime(refreshedAt)}</span>}
        <span className="text-[12px] font-medium text-ink">Rafael</span>
      </div>

      {/* tabs with live counters */}
      <nav aria-label="Views" className="order-3 -mx-1 flex w-full items-stretch gap-1 lg:order-2 lg:mx-auto lg:h-full lg:w-auto lg:gap-1.5">
        {VIEWS.map((v, i) => {
          const Icon = VIEW_ICONS[v];
          const on = v === view;
          const b = badge[v];
          const tone = TONE[b.tone];
          return (
            <motion.button
              key={v}
              type="button"
              aria-label={v}
              aria-current={on ? "page" : undefined}
              onClick={() => onView(v)}
              initial={reduce ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + i * 0.06, ease: EASE }}
              className={`focus-ring group relative flex flex-1 flex-col items-center justify-center gap-1 rounded-t-[9px] px-1 pb-2.5 pt-1 transition-colors lg:flex-none lg:flex-row lg:gap-2 lg:px-3.5 lg:pb-0 lg:pt-0 ${on ? "text-ink" : "text-mute hover:text-ink"}`}
            >
              {on ? (
                <motion.span
                  layoutId="tab-glow"
                  className="absolute inset-0 rounded-t-[9px] bg-[radial-gradient(80%_90%_at_50%_100%,rgba(61,219,181,0.16),transparent_70%)]"
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                />
              ) : (
                <span className="absolute inset-x-1 inset-y-1 rounded-[8px] bg-white/[0.035] opacity-0 transition-opacity group-hover:opacity-100 lg:inset-y-3" />
              )}
              <Icon size={16} strokeWidth={1.9} className={`relative ${on ? "text-secure" : ""}`} aria-hidden />
              <span className="relative text-[11px] font-medium lg:text-[13px]">{v}</span>
              <span
                title={b.title}
                className="absolute right-1 top-0.5 flex items-center gap-1 rounded-[5px] px-1.5 py-[1px] font-mono text-[10px] tabular lg:relative lg:right-auto lg:top-auto lg:text-[10.5px]"
                style={{ color: tone.fg, background: tone.bg, boxShadow: `inset 0 0 0 1px ${tone.ring}` }}
              >
                {b.live && live ? <span className="live-dot size-1 rounded-full bg-threat text-threat" /> : null}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={counts[v]}
                    initial={reduce ? false : { y: -8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 8, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="inline-block"
                  >
                    {counts[v] ?? "—"}
                  </motion.span>
                </AnimatePresence>
              </span>
              {on ? (
                <motion.span
                  layoutId="tab-line"
                  className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-secure shadow-[0_0_12px_1px_rgba(61,219,181,0.7)]"
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                />
              ) : null}
            </motion.button>
          );
        })}
      </nav>

      {/* severity threshold */}
      {(view === "Threats" || view === "Incidents") && <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="order-4 -mt-0.5 mb-3 flex w-full items-center justify-between gap-2 lg:order-3 lg:my-0 lg:w-auto lg:justify-end"
      >
        <span className="label-caps text-[10px] text-mute">Severidade</span>
        <div role="radiogroup" aria-label="Filtrar por severidade" className="chip flex items-center gap-0.5 rounded-[9px] p-[3px]">
          {SEV_FILTERS.map((f) => {
            const on = f.id === sev;
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={on}
                title={f.label}
                onClick={() => onSev(f.id)}
                className={`focus-ring relative flex items-center gap-1.5 rounded-[7px] px-2 py-[4px] text-[11.5px] font-medium transition-colors ${on ? "text-ink" : "text-mute hover:text-ink"}`}
              >
                {on ? (
                  <motion.span
                    layoutId="sev-thumb"
                    className="absolute inset-0 rounded-[7px] bg-panel-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(138,151,168,0.2)]"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 38 }}
                  />
                ) : null}
                <span className="relative size-1.5 rounded-full" style={{ background: f.color, boxShadow: on ? `0 0 8px ${f.color}` : undefined }} />
                <span className="relative">{f.short}</span>
              </button>
            );
          })}
        </div>
      </motion.div>}

      {/* a beam scanning along the bottom edge */}
      {!reduce ? (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-px overflow-hidden">
          <span className="nav-scan absolute inset-y-0 left-0 w-1/4 bg-[linear-gradient(90deg,transparent,rgba(61,219,181,0.8),transparent)]" />
        </span>
      ) : null}
    </motion.header>
  );
}
