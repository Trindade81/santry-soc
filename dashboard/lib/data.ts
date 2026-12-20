import type { Alert, Overview } from "./wazuh";

export const VIEWS = ["Threats", "Incidents", "Assets", "Compliance"] as const;
export type ViewName = (typeof VIEWS)[number];
export type Severity = "critical" | "high" | "medium" | "low";
export type SevFilter = "all" | Severity;
export const SEV_COLOR = { critical: "#FF3B5C", high: "#FF7A3D", medium: "#FFB020", low: "#5AA9FF" };
export const SEV_LABEL = { critical: "Crítico", high: "Alto", medium: "Médio", low: "Baixo" };
export const SEV_FILTERS: { id: SevFilter; label: string; short: string; color: string }[] = [
  { id: "all", label: "Todos os níveis", short: "Todos", color: "#8A97A8" },
  { id: "medium", label: "Nível 7 ou acima", short: "Méd+", color: SEV_COLOR.medium },
  { id: "high", label: "Nível 10 ou acima", short: "Alto+", color: SEV_COLOR.high },
  { id: "critical", label: "Nível 13 ou acima", short: "Crít", color: SEV_COLOR.critical },
];
const minimum = { all: 0, low: 0, medium: 7, high: 10, critical: 13 };
export const passes = (level: number, filter: SevFilter) => level >= minimum[filter];
export const severity = (level: number): Severity =>
  level >= 13 ? "critical" : level >= 10 ? "high" : level >= 7 ? "medium" : "low";

export type OpsData = {
  refreshedAt: string;
  blocks: { current: number; total: number } | null;
  sca: {
    unreadableAgents: number;
    policies: {
      agentId: string; policyId: string; policy: string; passed: number; failed: number;
      notApplicable: number; scannedAt: string;
    }[];
  } | null;
};

export type LiveData = Overview & { alerts: Alert[]; refreshedAt: string; ops: OpsData | null };
export const localTime = (time: string) => {
  const date = new Date(time);
  return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleTimeString("pt-BR", {
    timeZone: "Europe/Dublin", hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
};
