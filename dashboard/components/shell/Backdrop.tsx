"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/lib/reduced-motion";
import { useEffect, useState } from "react";

/** Fixed backdrop: light wells, fine grid, film grain and a vignette. */
export function Backdrop() {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9 }}
    >
      <div className="bg-wells absolute inset-0" />
      <div className="bg-grid absolute inset-0" />
      <div className="grain absolute inset-0 opacity-[0.035]" />
      <div className="absolute inset-0 bg-[radial-gradient(130%_100%_at_50%_40%,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
    </motion.div>
  );
}

/** Intro: one scanning beam sweeps the whole screen from top to bottom as the console boots. */
export function IntroScan() {
  const reduce = useReducedMotion();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setDone(true), 1500);
    return () => window.clearTimeout(id);
  }, []);
  if (reduce || done) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <motion.div
        className="absolute inset-x-0 top-0 h-[38vh]"
        initial={{ y: "-40vh", opacity: 1 }}
        animate={{ y: "105vh", opacity: [1, 1, 0] }}
        transition={{ duration: 1.25, ease: [0.5, 0, 0.3, 1], opacity: { times: [0, 0.8, 1], duration: 1.25 } }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(61,219,181,0.05)_70%,rgba(61,219,181,0.12))]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-secure shadow-[0_0_24px_4px_rgba(61,219,181,0.55)]" />
      </motion.div>
    </div>
  );
}
