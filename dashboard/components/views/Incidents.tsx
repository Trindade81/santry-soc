"use client";

import { useState } from "react";
import { localTime, passes, severity, type SevFilter } from "@/lib/data";
import { int } from "@/lib/format";
import type { IncidentRow } from "@/lib/wazuh";
import { SevChip, ViewHeader } from "../ui/Bits";
import { Inactive } from "../ui/Inactive";
import { Panel, PanelHead } from "../ui/Panel";

export function Incidents({ incidents, sev, unavailable }: {
  incidents?: IncidentRow[]; sev: SevFilter; unavailable: boolean;
}) {
  const [selected, setSelected] = useState<string>();
  const rows = incidents?.filter(({ level }) => passes(level, sev)).sort((a, b) =>
    b.level - a.level || b.last.localeCompare(a.last),
  );
  const keyOf = (item: IncidentRow) => JSON.stringify([item.ruleId, item.rule]);
  const active = rows?.find((item) => keyOf(item) === selected) ?? rows?.[0];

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
          <Inactive title="Linha do tempo" source="Cronologia por caso." className="min-h-40 lg:col-span-2" />
          <Inactive title="Hosts afetados" source="Associação entre casos e hosts." />
          <Inactive title="Playbook" source="Catálogo de ações de resposta." />
        </div>
      </div>
    </div>
  );
}
