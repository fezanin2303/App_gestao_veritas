import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { FlowChart, MonthChart } from "@/components/charts";
import { Shell } from "@/components/shell";
import { TODAY, cashPending, chartSeries, consolidated, fiscalOf, formatLong, groupSum, labelOf, money, monthSeries, netOf, pendingReceipts, periodMovements, yearMovements } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const methods = useFinance((state) => state.methods);
  const openEditor = useFinance((state) => state.openEditor);
  const period = useFinance((state) => state.period);
  const view = useMemo(() => periodMovements(movements, period), [movements, period]);
  const year = useMemo(() => fiscalOf(yearMovements(movements)), [movements]);
  const flow = fiscalOf(view);
  const saldo = consolidated(movements, accounts);
  const pendingSum = cashPending(movements).reduce((sum, item) => sum + item.amount, 0);
  const waitingNet = pendingReceipts(movements).reduce((sum, item) => sum + netOf(item), 0);
  const slices = groupSum(view, "out", "categoryId", (id) => labelOf(categories, id), "operacao");
  const maxSlice = slices[0]?.value ?? 1;
  const chart = chartSeries(movements, period);
  const months = monthSeries(movements);

  return (
    <Shell>
      {accounts.length === 0 || categories.length === 0 || methods.length === 0 ? (
        <section className="mb-4 rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-lg font-semibold text-fg">Primeiro cadastro</h2>
          <p className="mt-1 text-sm text-muted">Sem conta, categoria e forma de pagamento o lançamento não tem onde cair.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => openEditor({ kind: "account", id: null })} className={"h-11 rounded-xl px-4 text-sm font-semibold " + (accounts.length ? "border border-line text-fg" : "bg-mint text-white")}>
              {accounts.length ? "Conta ok" : "Criar conta"}
            </button>
            <button type="button" onClick={() => openEditor({ kind: "category", id: null })} className={"h-11 rounded-xl px-4 text-sm font-semibold " + (categories.length ? "border border-line text-fg" : "bg-fg text-white")}>
              {categories.length ? "Categoria ok" : "Criar categoria"}
            </button>
            <button type="button" onClick={() => openEditor({ kind: "method", id: null })} className={"h-11 rounded-xl px-4 text-sm font-semibold " + (methods.length ? "border border-line text-fg" : "bg-fg text-white")}>
              {methods.length ? "Forma ok" : "Criar forma de pagamento"}
            </button>
          </div>
        </section>
      ) : null}
      <section className="erp-window">
        <header className="erp-caption">Indicadores do período</header>
        <div className="grid grid-cols-2 divide-x divide-y divide-line lg:grid-cols-5 lg:divide-y-0">
          <Metric label="Em caixa" value={money(saldo)} hint={formatLong(TODAY)} negative={saldo < 0} />
          <Metric label="Entradas" value={money(flow.entradas)} hint="No período" />
          <Metric label="Contas pagas" value={money(flow.despesas)} hint="Sem retirada de sócio" negative={flow.despesas > 0} />
          <Metric label="Após retiradas" value={money(year.aposRetiradas)} hint={`Ano · lucro ${money(year.lucro)}`} negative={year.aposRetiradas < 0} />
          <Metric label="A receber" value={money(waitingNet)} hint="Líquido, ainda não caiu" />
        </div>
      </section>
      <section className="mt-2 grid gap-2 lg:grid-cols-2">
        <article className="erp-window">
          <header className="erp-caption">Fluxo do período</header>
          <div className="p-2">
            <FlowChart rows={chart} />
          </div>
        </article>
        <article className="erp-window">
          <header className="erp-caption">Mês a mês</header>
          <div className="p-2">
            <MonthChart rows={months} />
          </div>
        </article>
      </section>
      <section className="mt-2 grid gap-2 lg:grid-cols-5">
        <article className="erp-window lg:col-span-3">
          <header className="erp-caption">Saídas por categoria</header>
          {slices.length === 0 ? <p className="px-2 py-4 text-xs text-muted">Nenhuma conta paga neste período.</p> : null}
          <ul>
            {slices.slice(0, 8).map((slice) => (
              <li key={slice.id} className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-line px-2 py-1.5 text-xs">
                <span className="truncate">{slice.name}</span>
                <span className="tabular-nums">{money(slice.value)}</span>
                <span className="col-span-2 h-1 bg-panel-2">
                  <span className="block h-1 bg-mint" style={{ width: `${Math.max(4, (slice.value / maxSlice) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </article>
        <article className="erp-window lg:col-span-2">
          <header className="erp-caption">Espécie sem nota</header>
          <p className={"px-2 pt-3 text-lg font-semibold tabular-nums " + (pendingSum > 0 ? "text-clay" : "text-fg")}>{money(pendingSum)}</p>
          <p className="px-2 py-2 text-xs text-muted">Dinheiro ainda não declarado. No caixa, filtre Sem nota.</p>
        </article>
      </section>
    </Shell>
  );
}

function Metric({ label, value, hint, negative }: { label: string; value: string; hint: string; negative?: boolean }) {
  return (
    <div className="px-2 py-2">
      <p className="text-[11px] text-muted">{label}</p>
      <p className={"text-sm font-semibold tabular-nums " + (negative ? "text-clay" : "text-fg")}>{value}</p>
      <p className="truncate text-[11px] text-muted">{hint}</p>
    </div>
  );
}