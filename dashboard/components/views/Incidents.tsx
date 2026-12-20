"use client";

import { useState } from "react";
import { localTime, passes, severity, type SevFilter } from "@/lib/data";
import { int } from "@/lib/format";
import type { IncidentRow } from "@/lib/wazuh";
import { SevChip, ViewHeader } from "../ui/Bits";
import { Panel, PanelHead } from "../ui/Panel";

const hourLabel = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "Europe/Dublin", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23", timeZoneName: "shortOffset",
});

export function Incidents({ incidents, sev, unavailable }: {
  incidents?: IncidentRow[]; sev: SevFilter; unavailable: boolean;
}) {
  const [selected, setSelected] = useState<string>();
  const rows = incidents?.filter(({ level }) => passes(level, sev)).sort((a, b) =>
    b.level - a.level || b.last.localeCompare(a.last),
  );
  const keyOf = (item: IncidentRow) => JSON.stringify([item.ruleId, item.rule]);
  const active = rows?.find((item) => keyOf(item) === selected) ?? rows?.[0];
  const peak = Math.max(1, ...(active?.timeline.map(({ count }) => count) ?? []));

  return (
    <div className="flex flex-col gap-3.5 lg:min-h-full">
      <ViewHeader eyebrow="Incidents · Wazuh" title="Fila de regras prioritárias"
        sub="Regras de nível 10 ou acima nas últimas 24 horas" delay={0.05} live={!!incidents && !unavailable} />
      <div className="grid gap-3.5 lg:grid-cols-12">
        <Panel delay={0.08} className="min-h-56 p-4 lg:col-span-4">
          <PanelHead eyebrow="Fila" title="Por severidade" right={<span className="font-mono text-xs text-mute">{rows?.length ?? "—"}</span>} />
          <ul className="scroll-thin mt-3 max-h-[34rem] space-y-2 overflow-y-auto">
            {rows?.map((item) => (
              <li key={keyOf(item)}>
                <button type="button" onClick={() => setSelected(keyOf(item))} aria-pressed={active === item}
                  className={`focus-ring flex w-full items-start justify-between gap-2 rounded-lg border p-3 text-left text-xs ${active === item ? "border-secure/50 bg-secure/10" : "border-white/10 hover:bg-white/5"}`}>
                  <span className="text-ink">{item.rule}</span>
                  <SevChip compact sev={severity(item.level)} />
                </button>
              </li>
            ))}
          </ul>
          {!rows?.length && <p className="mt-4 text-xs text-mute">{rows ? "Sem regras para este filtro." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
        </Panel>
        <div className="grid gap-3.5 lg:col-span-8 lg:grid-cols-2">
          {active && <Panel delay={0.1} className="bold-red p-4 lg:col-span-2">
            <PanelHead eyebrow="Regra selecionada" title={active.rule} right={<SevChip sev={severity(active.level)} />} />
            <p className="mt-2 font-mono text-xs text-mute">Regra {active.ruleId} · {int(active.count)} ocorrências · última às {localTime(active.last)} (Dublin)</p>
          </Panel>}
          <Panel delay={0.14} className="min-h-40 p-4 lg:col-span-2">
            <PanelHead title="Linha do tempo" sub="Alertas por hora · Dublin · últimas 24 h" />
            {active?.timeline.length ? (
              <ol className="scroll-thin mt-3 max-h-56 space-y-2 overflow-auto text-xs">
                {active.timeline.map(({ start, count }) => (
                  <li key={start} className="flex items-center gap-2 sm:gap-3">
                    <time dateTime={new Date(start).toISOString()} className="shrink-0 font-mono text-mute">{hourLabel.format(start)}</time>
                    <span className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded bg-white/10" aria-hidden>
                      <span className="absolute inset-y-0 left-0 rounded bg-secure" style={{ width: `${100 * count / peak}%` }} />
                    </span>
                    <span className="min-w-8 text-right font-mono text-ink">{int(count)}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-4 text-xs text-mute">{active ? "Sem ocorrências na janela." : "Nenhuma regra disponível para seleção."}</p>}
          </Panel>
          <Panel delay={0.18} className="min-h-32 p-4">
            <PanelHead title="Agentes que reportaram" sub="Até 20 agentes · últimas 24 h" />
            {active?.reporters.length ? (
              <ul className="scroll-thin mt-3 max-h-56 divide-y divide-white/[0.06] overflow-auto">
                {active.reporters.map((agent) => (
                  <li key={agent.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="break-words text-ink">{agent.name || `Agente ${agent.id}`}</p>
                      <p className="mt-0.5 font-mono text-mute">ID {agent.id} · {localTime(agent.last)} (Dublin)</p>
                    </div>
                    <span className="shrink-0 font-mono text-ink">{int(agent.count)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-xs text-mute">{active ? "Sem agentes identificados para esta regra." : "Nenhuma regra disponível para seleção."}</p>}
          </Panel>
          <Panel delay={0.2} className="min-h-32 p-4">
            <PanelHead title="Playbook" sub={active ? `Triagem manual · regra ${active.ruleId}` : "Triagem manual de alertas"} />
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs text-mute">
              <li>Conferir a regra, a janela horária e o agente que reportou.</li>
              <li>Correlacionar o alerta com os logs do host e do sensor para identificar o destino observado.</li>
              <li>Registrar horários, evidências e a decisão de resposta no caso.</li>
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  );
}
