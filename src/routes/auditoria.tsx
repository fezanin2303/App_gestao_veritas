import { createFileRoute } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Shell } from "@/components/shell";
import { ROLE_LABEL } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/auditoria")({ component: Auditoria });

function Auditoria() {
  const audit = useFinance((state) => state.audit);
  return (
    <Shell>
      <p className="mb-4 max-w-2xl text-sm text-muted">Quem lançou, alterou nota, mexeu no estoque ou restaurou uma cópia. Os mais recentes ficam no topo.</p>
      {audit.length === 0 ? <p className="rounded-2xl border border-line bg-panel px-4 py-8 text-sm text-muted">Nenhum evento ainda. O histórico aparece quando alguém lançar, editar ou excluir.</p> : null}
      <ul className="flex flex-col gap-2">
        {audit.map((event) => (
          <li key={event.id} className="rounded-2xl border border-line bg-panel px-4 py-3">
            <p className="text-sm text-fg">{event.text}</p>
            <p className="mt-1 text-xs text-muted">
              {ROLE_LABEL[event.role]} · {format(parseISO(event.at), "d MMM yyyy · HH:mm", { locale: ptBR })}
            </p>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
