export const int = (v: number) => Math.round(v).toLocaleString("en-US");
export const compact = (v: number) => (Math.abs(v) >= 10000 ? `${(v / 1000).toFixed(1)}k` : int(v));
export const pct = (v: number, d = 0) => `${v.toFixed(d)}%`;
export const signedPct = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}%`;

/** 00:18:42 */
export const hms = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
