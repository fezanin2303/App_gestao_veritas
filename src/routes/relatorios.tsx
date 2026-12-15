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
      <div className="grid gap-3">
        <Table title="Receitas" rows={groupSum(view, "in", "categoryId", (id) => labelOf(categories, id))} />
        <Table title="Contas por categoria" rows={groupSum(view, "out", "categoryId", (id) => labelOf(categories, id), "operacao")} />
        <Table title="Retiradas por sócio" rows={groupSum(view, "out", "partnerId", (id) => labelOf(partners, id), "retirada")} />
        <Table title="Por centro de custo" rows={groupSum(view, "out", "centerId", (id) => labelOf(centers, id), "operacao")} />
        <Table title="Por forma de pagamento" rows={groupSum(view, "in", "methodId", (id) => labelOf(methods, id))} />
      </div>
    </Shell>
  );
}

function Table({ title, rows }: { title: string; rows: Array<{ id: string; name: string; value: number }> }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-panel">
      <h2 className="px-5 py-4 text-lg font-semibold text-fg">{title}</h2>
      <table className="w-full text-sm">
        <thead className="bg-panel-2 text-left text-xs text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Nome</th>
            <th className="px-4 py-3 text-right font-medium">Valor</th>
            <th className="px-4 py-3 text-right font-medium">Parte</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={3} className="px-4 py-6 text-muted">
                Sem movimento.
              </td>
            </tr>
          ) : null}
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-line">
              <td className="px-4 py-3 text-fg">{row.name}</td>
              <td className="px-4 py-3 text-right tabular-nums text-fg">{money(row.value)}</td>
              <td className="px-4 py-3 text-right tabular-nums text-muted">{total > 0 ? `${Math.round((row.value / total) * 100)}%` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
