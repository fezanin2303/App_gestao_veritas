import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { FlowChart } from "@/components/charts";
import { Shell } from "@/components/shell";
import {
  TODAY,
  accountBalance,
  billsMonth,
  cashPending,
  chartSeries,
  consolidated,
  fiscalOf,
  formatLong,
  formatMoneyInput,
  groupSum,
  labelOf,
  money,
  periodMovements,
  scheduledBills,
  sorted,
  stockQty,
  yearMovements,
} from "@/lib/finance/data";
import { useFinance, type LaunchPreset } from "@/lib/finance/store";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const bills = useFinance((state) => state.bills);
  const items = useFinance((state) => state.items);
  const stockMoves = useFinance((state) => state.stockMoves);
  const period = useFinance((state) => state.period);
  const tourHidden = useFinance((state) => state.tourHidden);
  const hideTour = useFinance((state) => state.hideTour);
  const openLaunch = useFinance((state) => state.openLaunch);
  const openEditor = useFinance((state) => state.openEditor);
  const view = useMemo(() => periodMovements(movements, period), [movements, period]);
  const year = useMemo(() => fiscalOf(yearMovements(movements)), [movements]);
  const flow = fiscalOf(view);
  const saldo = consolidated(movements, accounts);
  const pending = cashPending(movements);
  const pendingSum = pending.reduce((sum, item) => sum + item.amount, 0);
  const slices = groupSum(view, "out", "categoryId", (id) => labelOf(categories, id), "operacao");
  const maxSlice = slices[0]?.value ?? 1;
  const month = billsMonth(period);
  const agenda = month ? scheduledBills(movements, bills, month) : [];
  const recent = sorted(view).slice(0, 5);
  const chart = chartSeries(movements, period);
  const lows = items.filter((item) => stockQty(item.id, stockMoves) <= item.minQty);

  return (
    <Shell>
      {tourHidden ? null : (
        <section className="mb-4 flex flex-col gap-3 rounded-2xl border border-line bg-panel-2 p-4 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl text-sm text-fg">O lucro do ano separa as contas pagas das retiradas dos sócios. O inventário guarda medicamento, aplicação e DIU.</p>
          <div className="flex gap-2">
            <Link to="/lucro" className="inline-flex h-11 items-center rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink">
              Ver lucro
            </Link>
            <button type="button" onClick={hideTour} className="h-11 rounded-xl px-3 text-sm text-muted">
              Agora não
            </button>
          </div>
        </section>
      )}
      <Link to="/lucro" className={"mb-3 block rounded-2xl border p-5 " + (year.aposRetiradas < 0 ? "border-clay bg-panel" : "border-line bg-panel")}>
        <p className="text-sm text-muted">Caixa fiscal do ano, depois das contas e das retiradas</p>
        <p className={"mt-2 font-display text-4xl tabular-nums " + (year.aposRetiradas < 0 ? "text-clay" : "text-mint")}>{money(year.aposRetiradas)}</p>
        <p className="mt-2 text-sm text-muted">
          Lucro após contas {money(year.lucro)} · retiradas {money(year.retiradas)}
          {year.retiradas > year.lucro ? " · as retiradas passaram do lucro." : ""}
        </p>
      </Link>
      <section className="grid gap-3 md:grid-cols-4">
        <article className="rounded-2xl border border-line bg-panel p-5 md:col-span-2">
          <p className="text-sm text-muted">Saldo nas contas</p>
          <p className={"mt-2 font-display text-4xl tabular-nums " + (saldo < 0 ? "text-clay" : "text-fg")}>{money(saldo)}</p>
          <p className="mt-2 text-sm text-muted">Dinheiro que está no banco e no caixa · {formatLong(TODAY)}</p>
        </article>
        <Metric label="Entradas" value={money(flow.entradas)} tone="mint" />
        <Metric label="Contas pagas" value={money(flow.despesas)} tone="clay" />
      </section>
      <section className="mt-3 grid gap-3 lg:grid-cols-5">
        <article className="rounded-2xl border border-line bg-panel p-5 lg:col-span-3">
          <h2 className="text-xl text-fg">Fluxo operacional</h2>
          <p className="mb-4 text-sm text-muted">Retiradas de sócios ficam de fora deste gráfico.</p>
          <FlowChart rows={chart} />
        </article>
        <article className="rounded-2xl border border-line bg-panel p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl text-fg">Inventário curto</h2>
            <Link to="/inventario" className="text-sm text-mint">
              Abrir
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {lows.length === 0 ? <li className="text-sm text-muted">Nenhum item no mínimo.</li> : null}
            {lows.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-fg">{item.name}</span>
                <span className="tabular-nums text-clay">
                  {stockQty(item.id, stockMoves)} {item.unit}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">Espécie sem nota: {money(pendingSum)}</p>
        </article>
      </section>
      <section className="mt-3 grid gap-3 lg:grid-cols-2">
        <article className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-fg">Contas</h2>
            <button type="button" onClick={() => openEditor({ kind: "account", id: null })} className="text-sm text-mint">
              Nova conta
            </button>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {accounts.map((account) => {
              const balance = accountBalance(account.id, movements, accounts);
              return (
                <li key={account.id} className="flex items-center justify-between gap-3 py-3">
                  <button type="button" onClick={() => openEditor({ kind: "account", id: account.id })} className="text-left">
                    <span className="block text-sm text-fg">{account.name}</span>
                    <span className="text-xs text-mint">Editar</span>
                  </button>
                  <span className={"tabular-nums text-sm " + (balance < 0 ? "text-clay" : "text-fg")}>{money(balance)}</span>
                </li>
              );
            })}
          </ul>
        </article>
        <article className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-xl text-fg">Para onde saiu</h2>
          <ul className="mt-4 space-y-3">
            {slices.slice(0, 5).map((slice) => (
              <li key={slice.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <button type="button" className="text-fg" onClick={() => openEditor({ kind: "category", id: slice.id })}>
                    {slice.name}
                  </button>
                  <span className="tabular-nums text-muted">{money(slice.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink">
                  <div className="h-full rounded-full bg-clay" style={{ width: `${Math.max(8, (slice.value / maxSlice) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>
      <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl text-fg">Últimos lançamentos</h2>
          <Link to="/caixa" className="text-sm text-mint">
            Ver caixa
          </Link>
        </div>
        <ul className="mt-2 divide-y divide-line">
          {recent.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => openLaunch({ editId: item.id })} className="flex w-full items-center justify-between gap-3 py-3 text-left">
                <span>
                  <span className="block text-sm text-fg">{item.description}</span>
                  <span className="text-xs text-mint">Editar · {item.nature === "retirada" ? "retirada" : item.direction === "in" ? "entrada" : "conta"}</span>
                </span>
                <span className={"tabular-nums text-sm " + (item.direction === "in" ? "text-mint" : "text-clay")}>
                  {item.direction === "in" ? "+" : "−"} {money(item.amount)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {agenda.length > 0 && month ? (
        <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl text-fg">Contas do mês</h2>
            <button type="button" onClick={() => openEditor({ kind: "bill", id: null })} className="text-sm text-mint">
              Nova
            </button>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {agenda.map((bill) => (
              <li key={bill.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm text-fg">
                  Dia {bill.day} · {bill.description} · {money(bill.amount)}
                </span>
                <span className="flex gap-2">
                  <button type="button" onClick={() => openEditor({ kind: "bill", id: bill.id })} className="h-11 rounded-xl border border-line px-3 text-sm">
                    Editar
                  </button>
                  {bill.launchedId ? (
                    <button type="button" onClick={() => openLaunch({ editId: bill.launchedId ?? undefined })} className="h-11 text-sm text-mint">
                      Lançada
                    </button>
                  ) : (
                    <button type="button" onClick={() => openLaunch({ preset: billPreset(bill) })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink">
                      Lançar
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Shell>
  );
}

function billPreset(bill: { id: string; at: string; amount: number; categoryId: string; methodId: string; accountId: string; centerId: string; description: string; party: string }): LaunchPreset {
  return {
    mode: "out",
    at: bill.at,
    time: "09:00",
    amount: formatMoneyInput(bill.amount),
    categoryId: bill.categoryId,
    methodId: bill.methodId,
    accountId: bill.accountId,
    centerId: bill.centerId,
    description: bill.description,
    party: bill.party,
    serviceId: "",
    payerId: "",
    partnerId: "",
    counterAccountId: "",
    nf: "nao",
    billId: bill.id,
  };
}

function Metric({ label, value, tone }: { label: string; value: string; tone: "mint" | "clay" }) {
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={"mt-2 font-display text-2xl tabular-nums " + (tone === "mint" ? "text-mint" : "text-clay")}>{value}</p>
    </article>
  );
}
