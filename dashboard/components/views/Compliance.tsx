import { int } from "@/lib/format";
import type { OpsData } from "@/lib/data";
import { ViewHeader } from "../ui/Bits";
import { Inactive } from "../ui/Inactive";
import { Panel, PanelHead } from "../ui/Panel";

const scanTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "Europe/Dublin", dateStyle: "short", timeStyle: "short",
});

export function Compliance({ sca }: { sca?: OpsData["sca"] }) {
  return (
    <div className="flex flex-col gap-3.5 lg:min-h-full">
      <ViewHeader eyebrow="Compliance · Wazuh SCA" title="Conformidade"
        sub="Última avaliação de configuração por agente e política" delay={0.05} live={!!sca} />
      {sca ? (
        <Panel className="min-h-80 p-4">
          <PanelHead title="Avaliações dos agentes" sub="Horários em Dublin" />
          {sca.unreadableAgents > 0 && <p className="mt-3 text-xs text-mute">{int(sca.unreadableAgents)} bases de agente indisponíveis nesta coleta.</p>}
          {sca.policies.length > 0 ? (
            <div className="scroll-thin mt-3 overflow-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-mute"><tr><th className="py-2 pr-3">Agente</th><th className="pr-3">Política</th><th className="pr-3">Aprovadas</th><th className="pr-3">Reprovadas</th><th className="pr-3">Não aplicáveis</th><th>Última avaliação</th></tr></thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {sca.policies.map((row) => (
                    <tr key={JSON.stringify([row.agentId, row.policyId])}>
                      <td className="py-3 pr-3 font-mono">{row.agentId}</td>
                      <td className="pr-3">{row.policy}</td>
                      <td className="pr-3 font-mono text-secure">{int(row.passed)}</td>
                      <td className="pr-3 font-mono text-threat">{int(row.failed)}</td>
                      <td className="pr-3 font-mono text-mute">{int(row.notApplicable)}</td>
                      <td className="font-mono text-mute">{scanTime.format(new Date(row.scannedAt))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="mt-4 text-xs text-mute">Nenhuma avaliação concluída disponível.</p>}
        </Panel>
      ) : <Inactive title="Conformidade" source="Resumo do SCA indisponível nesta coleta." className="min-h-80 lg:flex-1" />}
    </div>
  );
}
