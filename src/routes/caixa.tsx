import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BalanceChart } from "@/components/charts";
import { MovementList } from "@/components/movements";
import { Shell } from "@/components/shell";
import { accountBalance, balanceSeries, labelOf, money, periodMovements, sorted } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/caixa")({ component: Caixa });

type Flow = "all" | "in" | "out" | "retirada" | "transferencia" | "cash";

function Caixa() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const period = useFinance((state) => state.period);
  const openEditor = useFinance((state) => state.openEditor);
  const [flow, setFlow] = useState<Flow>("all");
  const [account, setAccount] = useState("all");
  const [query, setQuery] = useState("");
  const series = useMemo(() => balanceSeries(periodMovements(movements, period), accounts), [movements, period, accounts]);
  const total = accounts.reduce((sum, item) => sum + accountBalance(item.id, movements, accounts), 0);
  const items = useMemo(() => {
    const needle = query.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    return sorted(periodMovements(movements, period)).filter((item) => {
      if (flow === "in" && item.direction !== "in") return false;
      if (flow === "out" && item.nature !== "operacao") return false;
      if (flow === "out" && item.direction !== "out") return false;
      if (flow === "retirada" && item.nature !== "retirada") return false;
      if (flow === "transferencia" && item.nature !== "transferencia") return false;
      if (flow === "cash" && item.methodId !== "dinheiro") return false;
      if (account !== "all" && item.accountId !== account && item.counterAccountId !== account) return false;
      if (!needle) return true;
      return `${item.description} ${item.party}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().includes(needle) || labelOf(accounts, item.accountId).toLowerCase().includes(needle);
    });
  }, [movements, period, flow, account, query, accounts]);

  return (
    <Shell>
      <section className="mb-4 grid gap-3 lg:grid-cols-3">
        <article className="rounded-2xl border border-line bg-panel p-5">
          <p className="text-sm text-muted">Quanto tem em caixa</p>
          <p className={"mt-2 text-3xl font-semibold tabular-nums " + (total < 0 ? "text-clay" : "text-fg")}>{money(total)}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {accounts.length === 0 ? <li className="text-muted">Nenhuma conta cadastrada.</li> : null}
            {accounts.map((item) => {
              const balance = accountBalance(item.id, movements, accounts);
              return (
                <li key={item.id} className="flex justify-between gap-3">
                  <button type="button" onClick={() => openEditor({ kind: "account", id: item.id })} className="text-fg">
                    {item.name}
                  </button>
                  <span className={"tabular-nums " + (balance < 0 ? "text-clay" : "text-fg")}>{money(balance)}</span>
                </li>
              );
            })}
          </ul>
        </article>
        <article className="rounded-2xl border border-line bg-panel p-5 lg:col-span-2">
          <h2 className="text-lg font-semibold text-fg">Saldo ao longo do período</h2>
          <BalanceChart rows={series} />
        </article>
      </section>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar" className="h-11 w-full rounded-xl border border-line bg-panel px-3 text-sm lg:max-w-sm" />
        <div className="flex gap-1 overflow-x-auto">
          {(
            [
              ["all", "Tudo"],
              ["in", "Entradas"],
              ["out", "Contas"],
              ["retirada", "Retiradas"],
              ["transferencia", "Transferências"],
              ["cash", "Espécie"],
            ] as Array<[Flow, string]>
          ).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFlow(id)} className={"h-11 shrink-0 rounded-xl px-3 text-sm " + (flow === id ? "bg-mint text-white" : "text-fg")}>
              {label}
            </button>
          ))}
        </div>
        <select value={account} onChange={(event) => setAccount(event.target.value)} className="h-11 rounded-xl border border-line bg-panel px-3 text-sm">
          <option value="all">Todas as contas</option>
          {accounts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <p className="mb-3 text-sm text-muted">{items.length} lançamentos.</p>
      <MovementList items={items} empty="Nenhum lançamento. Use Lançar para a primeira entrada ou saída." />
    </Shell>
  );
}
