"use client";

import { Pause, Play } from "lucide-react";
import { localTime, passes, severity, type LiveData, type SevFilter } from "@/lib/data";
import { int } from "@/lib/format";
import { GhostButton, SevChip, ViewHeader } from "../ui/Bits";
import { Inactive } from "../ui/Inactive";
import { Panel, PanelHead } from "../ui/Panel";

export function Threats({ data, sev, paused, unavailable, onPause }: {
  data?: LiveData; sev: SevFilter; paused: boolean; unavailable: boolean; onPause: () => void;
}) {
  const events = data?.alerts.filter((alert) => passes(alert.level, sev));
  const high = data?.levels.filter(({ level }) => level >= 10).reduce((sum, { count }) => sum + count, 0);
  const peak = data?.levels.reduce((max, { level, count }) => count > 0 ? Math.max(max, level) : max, -1);
  const peakCount = data?.levels.find(({ level }) => level === peak)?.count ?? 0;
  const blocks = data?.ops?.blocks;

  return (
    <div className="flex flex-col gap-3.5 lg:min-h-full">
      <ViewHeader eyebrow="Threats · Wazuh" title="Superfície sob monitoramento" sub="Alertas do Wazuh nas últimas 24 horas" delay={0.05}
        live={!!data && !paused && !unavailable}
        actions={<GhostButton onClick={onPause} label={paused ? "Retomar atualizações" : "Pausar atualizações"} active={paused}>
          {paused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
          {paused ? "Retomar" : "Pausar"}
        </GhostButton>} />
      <div className="grid gap-3.5 lg:grid-cols-12">
        <Panel hud className="panel-hero min-h-72 p-4 lg:col-span-8">
          <PanelHead title="Topologia" sub="Fluxo de coleta documentado" />
          <ol className="mt-4 grid gap-2 sm:grid-cols-3">
            {["Switch gerenciado · espelhamento", "Raspberry Pi · sensor Suricata", "VPS · Wazuh Manager e Indexer"].map((stage) => (
              <li key={stage} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-ink">{stage}</li>
            ))}
          </ol>
          <div className="mt-5 border-t border-white/10 pt-3">
            <h3 className="text-xs font-medium text-ink">Agentes que reportaram ao Wazuh · 24 h</h3>
            {data?.agents.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {data.agents.map((agent) => (
                  <li key={agent.name} className="chip rounded-md px-2 py-1 text-xs text-mute">{agent.name}</li>
                ))}
              </ul>
            ) : <p className="mt-2 text-xs text-mute">{data ? "Nenhum agente reportou neste período." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
          </div>
        </Panel>
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          <Panel hud className="bold-amber min-h-32 flex-1 p-4">
            <PanelHead title="Nível de ameaça" sub="Maior nível do Wazuh · 24 h" />
            {peak !== undefined && peak >= 0 ? (
              <div className="mt-3">
                <div className="flex items-center gap-2"><span className="font-display text-4xl tabular">{peak}</span><SevChip sev={severity(peak)} /></div>
                <p className="mt-1 text-xs text-mute">{int(peakCount)} alertas nesse nível</p>
              </div>
            ) : <p className="mt-3 text-xs text-mute">{data ? "Nenhum alerta neste período." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
          </Panel>
          <div className="grid grid-cols-2 gap-3.5">
            <Panel className="bold-teal min-h-32 p-4">
              <PanelHead title="Alertas · 24 h" />
              <p className="mt-3 font-display text-4xl text-secure tabular">{data ? int(data.total) : "—"}</p>
              <p className="mt-1 text-[11px] text-mute">{high === undefined ? "Nível 10 ou acima" : `${int(high)} de nível 10 ou acima`}</p>
            </Panel>
            {blocks ? (
              <Panel className="min-h-32 p-4">
                <PanelHead title="Bloqueios" sub="Fail2Ban · SSH" />
                <p className="mt-3 font-display text-4xl tabular">{int(blocks.current)}</p>
                <p className="mt-1 text-[11px] text-mute">Ativos · {int(blocks.total)} no contador do jail</p>
              </Panel>
            ) : <Inactive title="Bloqueios" source="Contadores do Fail2Ban indisponíveis nesta coleta." />}
          </div>
        </div>
        <Panel delay={0.12} className="min-h-64 p-4 lg:col-span-7">
          <PanelHead eyebrow="Feed Wazuh" title="Alertas recentes" sub="Horário de Dublin · nível 3 ou acima" />
          <div className="scroll-thin mt-3 max-h-80 overflow-auto">
            <table className="w-full min-w-[510px] text-left text-xs">
              <thead className="font-mono text-[10px] uppercase tracking-wider text-dim">
                <tr><th className="py-2 pr-3">Hora</th><th className="pr-3">Origem</th><th className="pr-3">Regra</th><th className="pr-3">Agente</th><th className="min-w-[7rem] whitespace-nowrap pr-2">Nível</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {events?.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap py-2 pr-3 font-mono text-mute">{localTime(e.time)}</td>
                    <td className="pr-3 font-mono text-mute">{e.srcIp || "—"}</td>
                    <td className="min-w-36 break-words py-2 pr-3 text-ink">{e.rule}</td>
                    <td className="pr-3 text-mute">{e.agent}</td>
                    <td className="whitespace-nowrap pr-2"><span className="inline-flex items-center gap-1.5"><SevChip compact sev={severity(e.level)} /><span className="font-mono text-mute">{e.level}</span></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!events?.length && <p className="py-5 text-xs text-mute">{events ? "Sem alertas para este filtro." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
          </div>
        </Panel>
        <Panel className="min-h-64 p-4 lg:col-span-5">
          <PanelHead title="Serviços alvo" sub="Portas de destino nos alertas do Suricata · 24 h" />
          {data?.services.length ? (
            <div className="scroll-thin mt-3 overflow-auto">
              <table className="w-full min-w-[265px] text-left text-xs">
                <thead className="text-mute"><tr><th className="py-2 pr-3">Porta / protocolo</th><th className="pr-3">Aplicação comum</th><th className="text-right">Alertas</th></tr></thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.services.map((row) => (
                    <tr key={JSON.stringify([row.port, row.protocol])}>
                      <td className="py-2 pr-3 font-mono">{row.port} / {row.protocol}</td>
                      <td className="pr-3 text-mute">{row.application || "—"}</td>
                      <td className="text-right font-mono">{int(row.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mt-4 text-xs text-mute">{data ? "Nenhum serviço identificado no período." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
        </Panel>
      </div>
    </div>
  );
}
