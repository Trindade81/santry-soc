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
  return (
    <div className="flex flex-col gap-3.5 lg:min-h-full">
      <ViewHeader eyebrow="Threats · Wazuh" title="Superfície sob monitoramento" sub="Alertas do Wazuh nas últimas 24 horas" delay={0.05}
        live={!!data && !paused && !unavailable}
        actions={<GhostButton onClick={onPause} label={paused ? "Retomar atualizações" : "Pausar atualizações"} active={paused}>
          {paused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
          {paused ? "Retomar" : "Pausar"}
        </GhostButton>} />
      <div className="grid gap-3.5 lg:grid-cols-12">
        <Inactive title="Topologia" source="Inventário e relações entre segmentos de rede." className="min-h-72 lg:col-span-8" />
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          <Inactive title="Nível de ameaça" source="Pontuação de risco consolidada." className="bold-amber flex-1" />
          <div className="grid grid-cols-2 gap-3.5">
            <Panel className="bold-teal min-h-32 p-4">
              <PanelHead title="Alertas · 24 h" />
              <p className="mt-3 font-display text-4xl text-secure tabular">{data ? int(data.total) : "—"}</p>
              <p className="mt-1 text-[11px] text-mute">{high === undefined ? "Nível 10 ou acima" : `${int(high)} de nível 10 ou acima`}</p>
            </Panel>
            <Inactive title="Bloqueios" source="Ações confirmadas por firewall ou EDR." />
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
        <Inactive title="Serviços alvo" source="Identificação de serviços de destino." className="min-h-64 lg:col-span-5" />
      </div>
    </div>
  );
}
