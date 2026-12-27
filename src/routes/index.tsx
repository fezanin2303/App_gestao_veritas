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
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Metric label="Em caixa" value={money(saldo)} hint={formatLong(TODAY)} negative={saldo < 0} />
        <Metric label="Entradas" value={money(flow.entradas)} hint="No período escolhido" />
        <Metric label="Contas pagas" value={money(flow.despesas)} hint="Sem contar retirada de sócio" negative={flow.despesas > 0} />
        <Metric label="Após retiradas" value={money(year.aposRetiradas)} hint={`Ano · lucro ${money(year.lucro)} · retiradas ${money(year.retiradas)}`} negative={year.aposRetiradas < 0} />
        <Metric label="A receber" value={money(waitingNet)} hint="Líquido, ainda não caiu na conta" />
      </section>
      <section className="mt-3 grid gap-3 lg:grid-cols-2">
        <article className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-lg font-semibold text-fg">Fluxo do período</h2>
          <p className="mb-2 text-sm text-muted">Preto é entrada. Vinho é conta paga. Retirada de sócio fica de fora.</p>
          <FlowChart rows={chart} />
        </article>
        <article className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-lg font-semibold text-fg">Mês a mês</h2>
          <p className="mb-2 text-sm text-muted">A linha é o que sobra depois das contas e das retiradas.</p>
          <MonthChart rows={months} />
        </article>
      </section>
      <section className="mt-3 grid gap-3 lg:grid-cols-5">
        <article className="rounded-2xl border border-line bg-panel p-5 lg:col-span-3">
          <h2 className="text-lg font-semibold text-fg">Para onde saiu</h2>
          {slices.length === 0 ? <p className="mt-6 text-sm text-muted">Nenhuma conta paga neste período.</p> : null}
          <ul className="mt-4 space-y-3">
            {slices.slice(0, 6).map((slice) => (
              <li key={slice.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-fg">{slice.name}</span>
                  <span className="tabular-nums text-fg">{money(slice.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-panel-2">
                  <div className="h-full rounded-full bg-clay" style={{ width: `${Math.max(6, (slice.value / maxSlice) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </article>
        <article className="rounded-2xl border border-line bg-panel p-5 lg:col-span-2">
          <h2 className="text-lg font-semibold text-fg">Espécie sem nota</h2>
          <p className={"mt-4 text-3xl font-semibold tabular-nums " + (pendingSum > 0 ? "text-clay" : "text-fg")}>{money(pendingSum)}</p>
          <p className="mt-2 text-sm text-muted">Dinheiro em espécie que ainda não foi declarado. No caixa, filtre Sem nota e marque Emitida na linha.</p>
        </article>
      </section>
    </Shell>
  );
}

function Metric({ label, value, hint, negative }: { label: string; value: string; hint: string; negative?: boolean }) {
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={"mt-2 text-3xl font-semibold tabular-nums " + (negative ? "text-clay" : "text-fg")}>{value}</p>
      <p className="mt-2 text-xs text-muted">{hint}</p>
    </article>
  );
}