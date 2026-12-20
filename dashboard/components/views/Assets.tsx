"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { localTime } from "@/lib/data";
import { int } from "@/lib/format";
import type { AgentRow, DestinationRow } from "@/lib/wazuh";
import { ViewHeader } from "../ui/Bits";
import { Panel, PanelHead } from "../ui/Panel";

export function Assets({ agents, destinations, unavailable }: { agents?: AgentRow[]; destinations?: DestinationRow[]; unavailable: boolean }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const shown = agents?.filter(({ name, ip }) => `${name} ${ip}`.toLowerCase().includes(query));
  return (
    <div className="flex flex-col gap-3.5 lg:min-h-full">
      <ViewHeader eyebrow="Assets · Wazuh" title="Agentes monitorados"
        sub="Agentes que enviaram eventos nas últimas 24 horas" delay={0.05} live={!!agents && !unavailable} />
      <Panel delay={0.08} beam={false} className="flex items-center gap-2.5 px-3 py-2.5">
        <Search size={16} className="text-mute" aria-hidden />
        <input aria-label="Buscar por agente ou IP" placeholder="Buscar por agente ou IP" value={search}
          onChange={(event) => setSearch(event.target.value)} className="focus-ring w-full rounded-md bg-transparent px-2 py-1 text-sm text-ink placeholder:text-mute" />
      </Panel>
      <div className="grid gap-3.5 lg:grid-cols-12">
        <Panel hud className="panel-hero min-h-80 p-4 lg:col-span-7">
          <PanelHead title="Mapa de exposição" sub="Destinos observados pelo Suricata nas últimas 24 h" />
          <p className="mt-2 text-xs text-mute">Cobertura limitada ao tráfego observado pelo sensor.</p>
          {destinations?.length ? (
            <div className="scroll-thin mt-3 overflow-auto">
              <table className="w-full min-w-[360px] text-left text-xs">
                <thead className="text-mute"><tr><th className="py-2 pr-3">Destino</th><th className="pr-3">Protocolo</th><th className="pr-3">Porta</th><th className="text-right">Alertas</th></tr></thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {destinations.map((row) => (
                    <tr key={JSON.stringify([row.ip, row.protocol, row.port])}>
                      <td className="py-2 pr-3 font-mono">{row.ip}</td><td className="pr-3">{row.protocol}</td>
                      <td className="pr-3 font-mono">{row.port}</td><td className="text-right font-mono">{int(row.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mt-4 text-xs text-mute">{destinations ? "Nenhum destino observado com porta identificada." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
        </Panel>
        <Panel delay={0.12} className="min-h-80 p-4 lg:col-span-5">
          <PanelHead eyebrow="Inventário Wazuh" title="Agentes que reportaram" right={<span className="font-mono text-xs text-mute">{shown?.length ?? "—"}</span>} />
          <div className="scroll-thin mt-3 max-h-96 overflow-auto">
            <table className="w-full min-w-[390px] text-left text-xs">
              <thead className="font-mono text-[10px] uppercase tracking-wider text-dim"><tr><th className="py-2 pr-3">Agente</th><th className="pr-3">IP</th><th className="pr-3">Eventos</th><th>Último evento</th></tr></thead>
              <tbody className="divide-y divide-white/[0.06]">
                {shown?.map((agent) => (
                  <tr key={agent.name}>
                    <td className="py-2 pr-3 text-ink">{agent.name}</td>
                    <td className="pr-3 font-mono text-mute">{agent.ip || "—"}</td>
                    <td className="pr-3 font-mono text-ink">{int(agent.count)}</td>
                    <td className="font-mono text-mute">{localTime(agent.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!shown?.length && <p className="mt-4 text-xs text-mute">{shown ? "Nenhum agente encontrado." : unavailable ? "Consulta indisponível." : "Consultando o Wazuh…"}</p>}
        </Panel>
      </div>
    </div>
  );
}
