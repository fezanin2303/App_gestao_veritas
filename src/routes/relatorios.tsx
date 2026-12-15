import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { canExport, fiscalOf, groupSum, labelOf, money, periodMovements, sorted } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/relatorios")({ component: Relatorios });

function Relatorios() {
  const movements = useFinance((state) => state.movements);
  const categories = useFinance((state) => state.categories);
  const centers = useFinance((state) => state.centers);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const partners = useFinance((state) => state.partners);
  const period = useFinance((state) => state.period);
  const role = useFinance((state) => state.role);
  const openEditor = useFinance((state) => state.openEditor);
  const view = periodMovements(movements, period);
  const flow = fiscalOf(view);

  function exportCsv() {
    const lines = [
      ["data", "tipo", "natureza", "valor", "categoria", "conta", "descricao", "parte"].join(";"),
      ...sorted(view).map((item) => [item.at, item.direction === "in" ? "entrada" : "saida", item.nature, item.amount.toFixed(2).replace(".", ","), labelOf(categories, item.categoryId), labelOf(accounts, item.accountId), item.description, item.party].join(";")),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fluxo-periodo.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Planilha baixada.");
  }

  return (
    <Shell>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          Lucro após contas {money(flow.lucro)} · depois das retiradas {money(flow.aposRetiradas)}
        </p>
        <button type="button" disabled={!canExport(role)} onClick={exportCsv} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink disabled:bg-panel disabled:text-muted">
          {canExport(role) ? "Exportar CSV" : "Exportação da gestão"}
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Block title="Receitas" rows={groupSum(view, "in", "categoryId", (id) => labelOf(categories, id))} onEdit={(id) => openEditor({ kind: "category", id })} />
        <Block title="Contas por categoria" rows={groupSum(view, "out", "categoryId", (id) => labelOf(categories, id), "operacao")} onEdit={(id) => openEditor({ kind: "category", id })} />
        <Block title="Retiradas por sócio" rows={groupSum(view, "out", "partnerId", (id) => labelOf(partners, id), "retirada")} onEdit={(id) => openEditor({ kind: "partner", id })} />
      </div>
      <p className="mt-4 text-xs text-muted">Centros e formas continuam no cadastro. {labelOf(centers, "clinica")} · {labelOf(methods, "pix")}</p>
    </Shell>
  );
}

function Block({ title, rows, onEdit }: { title: string; rows: Array<{ id: string; name: string; value: number }>; onEdit: (id: string) => void }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <h2 className="text-xl text-fg">{title}</h2>
      <ul className="mt-4 space-y-3">
        {rows.length === 0 ? <li className="text-sm text-muted">Sem movimento.</li> : null}
        {rows.map((row) => (
          <li key={row.id}>
            <div className="flex justify-between gap-3 text-sm">
              <button type="button" onClick={() => onEdit(row.id)} className="text-left text-fg">
                {row.name}
              </button>
              <span className="tabular-nums text-muted">{money(row.value)}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-panel-2">
              <div className="h-full rounded-full bg-mint" style={{ width: `${(row.value / total) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}
