import Link from "next/link";
import { overview, recentAlerts, type Alert, type AgentRow, type IncidentRow, type Overview } from "@/lib/wazuh";
import { int } from "@/lib/format";

// Always render on the server, so every load queries the indexer again.
export const dynamic = "force-dynamic";

const VIEWS = [
  { id: "threats", label: "Threats" },
  { id: "incidents", label: "Incidents" },
  { id: "assets", label: "Assets" },
  { id: "compliance", label: "Compliance" },
  { id: "topology", label: "Topologia" },
  { id: "playbooks", label: "Playbooks" },
] as const;
type ViewId = (typeof VIEWS)[number]["id"];

const LIVE: ViewId[] = ["threats", "incidents", "assets"];

const TZ = "Europe/Dublin";
const when = (iso: string) => (iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: TZ, hour12: false }) : "—");

function severity(level: number) {
  if (level >= 12) return { label: "Critical", color: "#FF3B5C" };
  if (level >= 10) return { label: "High", color: "#FF7A3D" };
  if (level >= 7) return { label: "Medium", color: "#FFB020" };
  return { label: "Low", color: "#8A97A8" };
}

function Panel({ title, eyebrow, children, className = "" }: { title: string; eyebrow?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`panel p-5 ${className}`}>
      {eyebrow ? <p className="label-caps text-[10.5px] text-mute">{eyebrow}</p> : null}
      <h2 className="mt-1 font-display text-[22px] font-medium uppercase tracking-[0.06em] text-ink">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="panel p-4">
      <p className="label-caps text-[10px] text-mute">{label}</p>
      <p className="mt-2 font-display text-[34px] font-medium leading-none text-ink tabular">{value}</p>
      {note ? <p className="mt-2 text-[11.5px] text-mute">{note}</p> : null}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-8 text-center text-[13px] text-mute">{text}</p>;
}

function NotFunctional({ what, why }: { what: string; why: string }) {
  return (
    <Panel title={what} eyebrow="Sem dados · não funcional">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Valor" value="0" note="sem fonte conectada" />
        <Kpi label="Itens" value="0" note="sem fonte conectada" />
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-mute">{why}</p>
    </Panel>
  );
}

function ThreatsView({ alerts, data }: { alerts: Alert[]; data: Overview }) {
  const high = data.levels.filter((l) => l.level >= 10).reduce((a, l) => a + l.count, 0);
  const activeAgents = data.agents.length;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Alertas · 24 h" value={int(data.total)} note="todos os níveis" />
        <Kpi label="Nível alto ou crítico" value={int(high)} note="rule.level ≥ 10" />
        <Kpi label="Agentes que reportaram" value={int(activeAgents)} note="últimas 24 h" />
        <Kpi label="Nível de ameaça" value="0" note="não calculado nesta versão" />
      </div>
      <Panel title="Alertas recentes" eyebrow="Threats · Wazuh">
        {alerts.length === 0 ? (
          <Empty text="Nenhum alerta de nível 3 ou acima nas últimas 24 horas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[12.5px]">
              <thead className="font-mono text-[10px] uppercase tracking-[0.08em] text-dim">
                <tr>
                  <th className="py-2 pr-3 font-normal">Quando (Dublin)</th>
                  <th className="py-2 pr-3 font-normal">Nível</th>
                  <th className="py-2 pr-3 font-normal">Regra</th>
                  <th className="py-2 pr-3 font-normal">Agente</th>
                  <th className="py-2 font-normal">IP de origem</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => {
                  const sev = severity(a.level);
                  return (
                    <tr key={a.id} className="border-t border-white/[0.05]">
                      <td className="py-2 pr-3 font-mono text-mute">{when(a.time)}</td>
                      <td className="py-2 pr-3">
                        <span className="font-mono text-[11px] font-semibold" style={{ color: sev.color }}>
                          {a.level} · {sev.label}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-ink">
                        {a.rule} <span className="font-mono text-[10.5px] text-dim">#{a.ruleId}</span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-mute">{a.agent}</td>
                      <td className="py-2 font-mono text-mute">{a.srcIp || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function IncidentsView({ rows }: { rows: IncidentRow[] }) {
  return (
    <Panel title="Incidentes (nível 10 ou acima)" eyebrow="Incidents · Wazuh">
      <p className="mb-4 text-[12.5px] leading-relaxed text-mute">
        Cada linha é uma regra de alerta alta disparada nas últimas 24 horas. Não há fluxo de casos, responsáveis nem SLA nesta versão.
      </p>
      {rows.length === 0 ? (
        <Empty text="Nenhum alerta de nível 10 ou acima nas últimas 24 horas." />
      ) : (
        <ul className="divide-y divide-white/[0.05]">
          {rows.map((r) => {
            const sev = severity(r.level);
            return (
              <li key={r.ruleId + r.rule} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-ink">{r.rule}</p>
                  <p className="font-mono text-[10.5px] text-dim">regra #{r.ruleId} · última {when(r.last)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] font-semibold" style={{ color: sev.color }}>
                    nível {r.level} · {sev.label}
                  </span>
                  <span className="font-mono text-[12px] text-ink tabular">{int(r.count)}×</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function AssetsView({ agents }: { agents: AgentRow[] }) {
  return (
    <Panel title="Agentes monitorados" eyebrow="Assets · Wazuh">
      <p className="mb-4 text-[12.5px] leading-relaxed text-mute">
        Mostra só os agentes que enviaram eventos nas últimas 24 horas. Inventário de patches e exposição ainda não estão conectados.
      </p>
      {agents.length === 0 ? (
        <Empty text="Nenhum agente enviou eventos nas últimas 24 horas." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-[12.5px]">
            <thead className="font-mono text-[10px] uppercase tracking-[0.08em] text-dim">
              <tr>
                <th className="py-2 pr-3 font-normal">Agente</th>
                <th className="py-2 pr-3 font-normal">IP</th>
                <th className="py-2 pr-3 font-normal">Eventos · 24 h</th>
                <th className="py-2 font-normal">Último evento</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={a.name} className="border-t border-white/[0.05]">
                  <td className="py-2 pr-3 text-ink">{a.name}</td>
                  <td className="py-2 pr-3 font-mono text-mute">{a.ip || "—"}</td>
                  <td className="py-2 pr-3 font-mono text-ink tabular">{int(a.count)}</td>
                  <td className="py-2 font-mono text-mute">{when(a.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view: raw } = await searchParams;
  const view: ViewId = (VIEWS.map((v) => v.id) as string[]).includes(raw ?? "") ? (raw as ViewId) : "threats";

  let data: Overview | null = null;
  let alerts: Alert[] = [];
  let error: string | null = null;
  if (LIVE.includes(view)) {
    try {
      [data, alerts] = await Promise.all([overview(), recentAlerts(3, 50)]);
    } catch (e) {
      console.error("Wazuh:", e);
      error = e instanceof Error && /^O indexer respondeu HTTP \d{3}\.$/.test(e.message)
        ? e.message
        : "Falha na consulta ao Wazuh.";
    }
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-caps text-[10.5px] text-secure">Santry SOC · laboratório</p>
          <h1 className="mt-1 font-display text-[30px] font-medium uppercase tracking-[0.06em] text-ink">Painel de operações</h1>
        </div>
        <p className="font-mono text-[11px] text-dim">fonte: Wazuh indexer · últimas 24 h · {TZ}</p>
      </header>

      <nav className="mt-5 flex flex-wrap gap-2" aria-label="Visões">
        {VIEWS.map((v) => {
          const active = v.id === view;
          return (
            <Link
              key={v.id}
              href={`/?view=${v.id}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-[8px] border px-3 py-1.5 text-[12.5px] ${
                active ? "border-secure/50 bg-secure/10 text-ink" : "border-white/[0.08] text-mute hover:text-ink"
              }`}
            >
              {v.label}
              {!LIVE.includes(v.id) ? <span className="ml-2 font-mono text-[9.5px] text-amber">sem dados</span> : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6">
        {error ? (
          <Panel title="Não foi possível ler o Wazuh" eyebrow="Erro de conexão">
            <p className="text-[13px] text-mute">{error}</p>
            <p className="mt-3 text-[12px] text-dim">
              Confira se o indexer está de pé no VPS e se as variáveis WAZUH_INDEXER_* estão definidas.
            </p>
          </Panel>
        ) : view === "threats" && data ? (
          <ThreatsView alerts={alerts} data={data} />
        ) : view === "incidents" && data ? (
          <IncidentsView rows={data.incidents} />
        ) : view === "assets" && data ? (
          <AssetsView agents={data.agents} />
        ) : view === "compliance" ? (
          <NotFunctional
            what="Compliance"
            why="Nenhum framework de conformidade está ligado ao lab. Para ter dados reais, seria preciso mapear controles de normas reais (como PCI DSS ou NIST) a partir da avaliação de configuração (SCA) que o Wazuh já coleta, e registrar as evidências manualmente."
          />
        ) : view === "topology" ? (
          <NotFunctional
            what="Topologia"
            why="O mapa de rede ainda não existe. Para ter dados reais, seria preciso um inventário de zonas e hosts (desktop, Pi, VPS, switch) e os fluxos vindos do Suricata."
          />
        ) : view === "playbooks" ? (
          <NotFunctional
            what="Playbooks"
            why="Não há gerenciador de casos nem automação de resposta no lab. Os passos de resposta deste painel não estão conectados a nenhuma ação real."
          />
        ) : null}
      </div>
    </main>
  );
}
