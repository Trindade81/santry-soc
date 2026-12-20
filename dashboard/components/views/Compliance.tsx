import { ViewHeader } from "../ui/Bits";
import { Inactive } from "../ui/Inactive";

export function Compliance() {
  return (
    <div className="flex flex-col gap-3.5 lg:min-h-full">
      <ViewHeader eyebrow="Compliance" title="Conformidade" sub="Controles, auditorias e evidências" delay={0.05} live={false} />
      <Inactive title="Conformidade" source="Fonte de controles, auditorias e evidências." className="min-h-80 lg:flex-1" />
    </div>
  );
}
