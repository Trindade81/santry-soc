"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { type LiveData, type SevFilter, type ViewName } from "@/lib/data";
import { Backdrop, IntroScan } from "./shell/Backdrop";
import { TopBar } from "./shell/TopBar";
import { Threats } from "./views/Threats";
import { Incidents } from "./views/Incidents";
import { Assets } from "./views/Assets";
import { Compliance } from "./views/Compliance";

export default function App() {
  const [view, setView] = useState<ViewName>("Threats");
  const [sev, setSev] = useState<SevFilter>("all");
  const [paused, setPaused] = useState(false);
  const [data, setData] = useState<LiveData>();
  const [error, setError] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); }, [view]);

  useEffect(() => {
    if (paused) return;
    let request: AbortController | undefined;
    async function refresh() {
      if (request) return;
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/api/live", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Falha na consulta");
        const next: LiveData = await response.json();
        if (!controller.signal.aborted) {
          setData(next);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        request = undefined;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 15_000);
    return () => {
      window.clearInterval(timer);
      request?.abort();
    };
  }, [paused]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh font-sans text-ink antialiased lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden">
        <Backdrop />
        <TopBar view={view} onView={setView} sev={sev} onSev={setSev}
          counts={{ Threats: data?.total, Incidents: data?.incidents.length, Assets: data?.agents.length, Compliance: data?.ops?.sca?.policies.length }}
          refreshedAt={data?.refreshedAt} live={!!data && !error && !paused} />
        <main ref={mainRef} className="scroll-thin relative z-10 flex-1 px-4 pb-8 pt-4 lg:min-h-0 lg:overflow-y-auto lg:px-5 lg:pb-4">
          {view !== "Compliance" && error && (
            <p role="status" className="mb-3 rounded-lg border border-amber/35 bg-amber/10 px-4 py-2 text-sm text-ink">
              Wazuh indisponível. {data ? "Exibindo os últimos dados recebidos." : "Aguardando nova tentativa."}
            </p>
          )}
          <AnimatePresence mode="wait">
            <motion.div key={view} className="lg:h-full" exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}>
              {view === "Threats" && <Threats data={data} sev={sev} paused={paused} unavailable={error} onPause={() => setPaused(!paused)} />}
              {view === "Incidents" && <Incidents incidents={data?.incidents} sev={sev} unavailable={error} />}
              {view === "Assets" && <Assets agents={data?.agents} destinations={data?.destinations} unavailable={error} />}
              {view === "Compliance" && <Compliance sca={data?.ops?.sca} />}
            </motion.div>
          </AnimatePresence>
        </main>
        <IntroScan />
      </div>
    </MotionConfig>
  );
}
