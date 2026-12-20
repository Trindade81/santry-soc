import { CircleDashed } from "lucide-react";
import { Panel, PanelHead } from "./Panel";

export function Inactive({ title, source, className = "" }: {
  title: string; source: string; className?: string;
}) {
  return (
    <Panel hud beam={false} className={`panel-hero relative flex min-h-32 flex-col overflow-hidden p-4 ${className}`}>
      <PanelHead title={title} right={<span className="label-caps text-[10px] text-mute">Inativo</span>} />
      <div className="relative my-auto flex flex-col items-center gap-2 p-4 text-center">
        <CircleDashed size={23} strokeWidth={1.3} className="text-dim" aria-hidden />
        <p className="text-[12px] text-mute">Sem fonte conectada</p>
        <p className="text-[11px] text-mute">{source}</p>
      </div>
    </Panel>
  );
}
