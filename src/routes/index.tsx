import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FlowChart, MonthChart, SliceChart } from "@/components/charts";
import { Shell } from "@/components/shell";
import { TODAY, accountBalance, cashPending, chartSeries, consolidated, fiscalOf, formatDay, formatLong, groupSum, labelOf, money, monthSeries, netOf, pendingReceipts, periodMovements, sorted, yearMovements, type Movement, type Period } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/")({ component: Home });

type Lens = "caixa" | "entradas" | "saidas" | "lucro" | "receber";

function periodLabel(item: Movement, period: Period): string {
  if (period === "mes" || period === "anterior") return String(Number(item.at.slice(8, 10)));
  const [year, month] = item.at.split("-").map(Number);
  const label = new Date(year, month - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  return `${label}/${String(year).slice(2)}`;
}

function monthLabel(at: string): string {
  const [year, month] = at.split("-").map(Number);
  const label = new Date(year, month - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  return `${label}/${String(year).slice(2)}`;
}

function Home() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const methods = useFinance((state) => state.methods);
  const openEditor = useFinance((state) => state.openEditor);
  const openLaunch = useFinance((state) => state.openLaunch);
  const period = useFinance((state) => state.period);
  const [lens, setLens] = useState<Lens>("caixa");
  const [bucket, setBucket] = useState<string | null>(null);
  const [monthPick, setMonthPick] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const view = useMemo(() => periodMovements(movements, period), [movements, period]);
  const year = useMemo(() => fiscalOf(yearMovements(movements)), [movements]);
  const flow = fiscalOf(view);
  const saldo = consolidated(movements, accounts);
  const pendingSum = cashPending(movements).reduce((sum, item) => sum + item.amount, 0);
  const waiting = pendingReceipts(movements);
  const waitingNet = waiting.reduce((sum, item) => sum + netOf(item), 0);
  const slices = groupSum(view, "out", "categoryId", (id) => labelOf(categories, id), "operacao");
  const chart = chartSeries(movements, period);
  const months = monthSeries(movements);
  const totalOut = slices.reduce((sum, item) => sum + item.value, 0);

  const rows = useMemo(() => {
    let list = movements.filter((item) => item.nature !== "transferencia");
    if (lens === "entradas") list = view.filter((item) => item.direction === "in");
    else if (lens === "saidas") list = view.filter((item) => item.direction === "out" && item.nature === "operacao");
    else if (lens === "lucro") list = yearMovements(movements).filter((item) => item.nature === "retirada");
    else if (lens === "receber") list = waiting;
    else list = view.filter((item) => item.nature !== "transferencia");
    if (bucket && lens !== "receber" && lens !== "lucro") list = list.filter((item) => periodLabel(item, period) === bucket);
    if (monthPick && lens !== "receber") list = list.filter((item) => monthLabel(item.at) === monthPick);
    if (categoryId && lens !== "receber") list = list.filter((item) => item.categoryId === categoryId);
    return sorted(list).slice(0, 30);
  }, [movements, view, lens, bucket, monthPick, categoryId, period, waiting]);

  const balances = accounts
    .map((account) => ({ ...account, balance: accountBalance(account.id, movements, accounts) }))
    .sort((a, b) => b.balance - a.balance);

  function pickLens(next: Lens) {
    setLens(next);
    setBucket(null);
    setMonthPick(null);
    setCategoryId(null);
  }

  const tableTitle =
    lens === "receber" ? "Ainda não caiu na conta" : lens === "lucro" ? "Retiradas dos sócios no ano" : lens === "entradas" ? "Entradas do período" : lens === "saidas" ? "Contas pagas do período" : "Movimentos do período";

  return (
    <Shell>
      {accounts.length === 0 || categories.length === 0 || methods.length === 0 ? (
        <section className="mb-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold">Antes do primeiro lançamento</h2>
          <p className="mt-1 text-sm text-muted">O caixa precisa de uma conta, uma categoria e uma forma de pagamento.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => openEditor({ kind: "account", id: null })} className={"h-10 rounded-xl px-4 text-sm font-semibold " + (accounts.length ? "border border-line" : "bg-mint text-white")}>
              {accounts.length ? "Conta ok" : "Criar conta"}
            </button>
            <button type="button" onClick={() => openEditor({ kind: "category", id: null })} className={"h-10 rounded-xl px-4 text-sm font-semibold " + (categories.length ? "border border-line" : "bg-black text-white")}>
              {categories.length ? "Categoria ok" : "Criar categoria"}
            </button>
            <button type="button" onClick={() => openEditor({ kind: "method", id: null })} className={"h-10 rounded-xl px-4 text-sm font-semibold " + (methods.length ? "border border-line" : "bg-black text-white")}>
              {methods.length ? "Forma ok" : "Criar forma"}
            </button>
          </div>
        </section>
      ) : null}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <Kpi label="Em caixa" value={money(saldo)} hint={formatLong(TODAY)} on={lens === "caixa"} negative={saldo < 0} onClick={() => pickLens("caixa")} />
        <Kpi label="Entradas" value={money(flow.entradas)} hint="No período" on={lens === "entradas"} onClick={() => pickLens("entradas")} />
        <Kpi label="Contas pagas" value={money(flow.despesas)} hint="Sem retirada de sócio" on={lens === "saidas"} negative={flow.despesas > 0} onClick={() => pickLens("saidas")} />
        <Kpi label="Após retiradas" value={money(year.aposRetiradas)} hint={`Ano · lucro ${money(year.lucro)}`} on={lens === "lucro"} negative={year.aposRetiradas < 0} onClick={() => pickLens("lucro")} />
        <Kpi label="A receber" value={money(waitingNet)} hint={`${waiting.length} em aberto`} on={lens === "receber"} onClick={() => pickLens("receber")} />
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-5">
        <article className="rounded-2xl border border-line bg-white p-4 shadow-sm xl:col-span-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Fluxo do período</h2>
              <p className="text-xs text-muted">Preto entra. Vinho é conta paga. Clique numa coluna para ver só aquele dia.</p>
            </div>
            {bucket ? (
              <button type="button" onClick={() => setBucket(null)} className="h-8 rounded-lg bg-panel-2 px-2 text-xs">
                {bucket} ×
              </button>
            ) : null}
          </div>
          <FlowChart rows={chart} active={bucket ?? undefined} onSelect={(label) => setBucket((current) => (current === label ? null : label))} />
          <div className="mt-1 flex gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><i className="size-2.5 bg-black" /> Entradas {money(flow.entradas)}</span>
            <span className="inline-flex items-center gap-1.5"><i className="size-2.5 bg-mint" /> Contas {money(flow.despesas)}</span>
          </div>
        </article>
        <article className="rounded-2xl border border-line bg-white p-4 shadow-sm xl:col-span-2">
          <div className="mb-1 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Para onde saiu</h2>
              <p className="text-xs text-muted">Clique na fatia. A tabela abaixo acompanha.</p>
            </div>
            {categoryId ? (
              <button type="button" onClick={() => setCategoryId(null)} className="h-8 rounded-lg bg-panel-2 px-2 text-xs">
                Limpar
              </button>
            ) : null}
          </div>
          <SliceChart rows={slices.slice(0, 6)} active={categoryId ?? undefined} onSelect={(id) => setCategoryId((current) => (current === id ? null : id))} />
          <ul className="max-h-40 overflow-auto">
            {slices.slice(0, 6).map((slice) => (
              <li key={slice.id}>
                <button type="button" onClick={() => setCategoryId((current) => (current === slice.id ? null : slice.id))} className={"flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-panel-2 " + (categoryId === slice.id ? "bg-panel-2" : "")}>
                  <span className="truncate">{slice.name}</span>
                  <span className="shrink-0 tabular-nums">{money(slice.value)} <span className="text-xs text-muted">{totalOut ? `${Math.round((slice.value / totalOut) * 100)}%` : ""}</span></span>
                </button>
              </li>
            ))}
            {slices.length === 0 ? <li className="px-2 py-3 text-sm text-muted">Nenhuma conta paga neste período.</li> : null}
          </ul>
        </article>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-5">
        <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm xl:col-span-3">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">{tableTitle}</h2>
              <p className="text-xs text-muted">{rows.length === 0 ? "Nada neste recorte." : `${rows.length} linhas · clique para abrir`}</p>
            </div>
            {lens === "caixa" ? <span className="text-xs text-muted">Espécie sem nota {money(pendingSum)}</span> : null}
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-[#fafafa] text-left text-xs text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">Quando</th>
                  <th className="px-4 py-2 font-medium">Histórico</th>
                  <th className="px-4 py-2 font-medium">Categoria</th>
                  <th className="px-4 py-2 font-medium">Conta</th>
                  <th className="px-4 py-2 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="cursor-pointer border-t border-line hover:bg-[#faf6f7]" onClick={() => openLaunch({ editId: item.id })}>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{formatDay(item.at)}</td>
                    <td className="px-4 py-2.5">
                      <span className="block">{item.description}</span>
                      <span className="text-xs text-muted">{item.party || labelOf(methods, item.methodId)}</span>
                    </td>
                    <td className="px-4 py-2.5 text-muted">{labelOf(categories, item.categoryId)}</td>
                    <td className="px-4 py-2.5 text-muted">{labelOf(accounts, item.accountId)}</td>
                    <td className={"px-4 py-2.5 text-right font-medium tabular-nums " + (item.direction === "in" ? "text-fg" : "text-clay")}>
                      {item.direction === "in" ? "" : "−"}
                      {money(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm xl:col-span-2">
          <header className="border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold">Saldo por conta</h2>
            <p className="text-xs text-muted">Clique no nome para editar a conta.</p>
          </header>
          <table className="w-full text-sm">
            <tbody>
              {balances.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-muted">Nenhuma conta cadastrada.</td>
                </tr>
              ) : null}
              {balances.map((account) => (
                <tr key={account.id} className="border-t border-line">
                  <td className="px-4 py-2.5">
                    <button type="button" onClick={() => openEditor({ kind: "account", id: account.id })} className="text-left hover:underline">
                      {account.name}
                    </button>
                  </td>
                  <td className={"px-4 py-2.5 text-right font-medium tabular-nums " + (account.balance < 0 ? "text-clay" : "")}>{money(account.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      </section>

      <article className="mt-4 rounded-2xl border border-line bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Mês a mês</h2>
            <p className="text-xs text-muted">A linha é o que sobra depois das contas e das retiradas. Clique num mês para filtrar a tabela.</p>
          </div>
          {monthPick ? (
            <button type="button" onClick={() => setMonthPick(null)} className="h-8 rounded-lg bg-panel-2 px-2 text-xs">
              {monthPick} ×
            </button>
          ) : null}
        </div>
        <MonthChart rows={months} active={monthPick ?? undefined} onSelect={(label) => setMonthPick((current) => (current === label ? null : label))} />
      </article>
    </Shell>
  );
}

function Kpi({ label, value, hint, on, negative, onClick }: { label: string; value: string; hint: string; on: boolean; negative?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={"rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 " + (on ? "border-mint ring-2 ring-[#8C031C]/20" : "border-line")}>
      <span className="text-xs font-medium text-muted">{label}</span>
      <span className={"mt-2 block text-2xl font-semibold tabular-nums tracking-tight " + (negative ? "text-clay" : "text-fg")}>{value}</span>
      <span className="mt-1 block truncate text-xs text-muted">{hint}</span>
    </button>
  );
}
