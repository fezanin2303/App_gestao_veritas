import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BalanceChart } from "@/components/charts";
import { MovementList } from "@/components/movements";
import { Shell } from "@/components/shell";
import { TODAY, accountBalance, balanceSeries, billsMonth, formatDay, formatMoneyInput, glosaOf, labelOf, money, netOf, parseAmount, pendingReceipts, periodMovements, scheduledBills, sorted } from "@/lib/finance/data";
import { useFinance, type LaunchPreset } from "@/lib/finance/store";

export const Route = createFileRoute("/caixa")({ component: Caixa });

type Flow = "all" | "in" | "out" | "retirada" | "transferencia" | "cash" | "nota";

function Caixa() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const period = useFinance((state) => state.period);
  const openEditor = useFinance((state) => state.openEditor);
  const openLaunch = useFinance((state) => state.openLaunch);
  const settleMovement = useFinance((state) => state.settleMovement);
  const settleBatch = useFinance((state) => state.settleBatch);
  const payers = useFinance((state) => state.payers);
  const bills = useFinance((state) => state.bills);
  const [picked, setPicked] = useState<string[]>([]);
  const [deposit, setDeposit] = useState("");
  const [depositAccount, setDepositAccount] = useState("");
  const [depositAt, setDepositAt] = useState(TODAY);
  const [flow, setFlow] = useState<Flow>("all");
  const [account, setAccount] = useState("all");
  const [query, setQuery] = useState("");
  const month = billsMonth(period);
  const agenda = month ? scheduledBills(movements, bills, month) : [];
  const series = useMemo(() => balanceSeries(periodMovements(movements, period), accounts), [movements, period, accounts]);
  const waiting = pendingReceipts(movements);
  const waitingNet = waiting.reduce((sum, item) => sum + netOf(item), 0);
  const chosen = waiting.filter((item) => picked.includes(item.id));
  const expected = chosen.reduce((sum, item) => sum + item.amount, 0);
  const landed = parseAmount(deposit);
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
      if (flow === "nota" && (item.direction !== "in" || item.nature === "transferencia" || item.nf === "emitida")) return false;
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
      <section className="mb-4 overflow-hidden rounded-2xl border border-line">
        <div className="flex items-center justify-between bg-panel px-4 py-3">
          <h2 className="text-sm font-semibold text-fg">A receber</h2>
          <p className={"text-sm font-semibold tabular-nums " + (waitingNet > 0 ? "text-fg" : "text-muted")}>{money(waitingNet)}</p>
        </div>
        {waiting.length === 0 ? <p className="px-4 py-4 text-sm text-muted">Nada pendente. Dinheiro e PIX à vista entram no caixa na hora. Cartão fica aqui até cair na conta, já sem as taxas.</p> : null}
        <ul>
          {waiting.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
              <label className="flex min-w-0 items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={picked.includes(item.id)}
                  onChange={() => setPicked((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]))}
                />
                <span>
                  <span className="block text-sm text-fg">{item.description}</span>
                  <span className="text-xs text-muted">
                    {formatDay(item.settleAt || item.at)} · {labelOf(payers, item.payerId)} · cobrado {money(item.billed || item.amount)}
                    {item.fee ? ` − taxa ${money(item.fee)}` : ""} · previsto {money(item.amount)}
                    {glosaOf(item) > 0 ? ` · glosa ${money(glosaOf(item))}` : ""}
                    {item.nfNumber ? ` · NF ${item.nfNumber}` : ""}
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const error = settleMovement(item.id);
                  if (error) toast.error(error);
                }}
                className="h-10 shrink-0 rounded-xl bg-mint px-3 text-sm font-semibold text-white"
              >
                Recebido
              </button>
            </li>
          ))}
        </ul>
        {chosen.length > 0 ? (
          <form
            className="grid gap-2 border-t border-line bg-panel-2 p-4 sm:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (landed == null || !depositAccount) {
                toast.error("Informe a conta e o valor que caiu.");
                return;
              }
              const error = settleBatch({
                movementIds: chosen.map((item) => item.id),
                amount: landed,
                accountId: depositAccount,
                at: depositAt,
                payerId: chosen[0]?.payerId ?? "",
                note: `Lote ${labelOf(payers, chosen[0]?.payerId ?? "")}`,
              });
              if (error) toast.error(error);
              else {
                setPicked([]);
                setDeposit("");
              }
            }}
          >
            <select className="h-11 rounded-xl border border-line bg-white px-3 text-sm" value={depositAccount} onChange={(event) => setDepositAccount(event.target.value)} required>
              <option value="">Conta que recebeu</option>
              {accounts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <input className="h-11 rounded-xl border border-line bg-white px-3 text-sm" type="date" value={depositAt} onChange={(event) => setDepositAt(event.target.value)} required />
            <input className="h-11 rounded-xl border border-line bg-white px-3 text-sm" inputMode="decimal" value={deposit} onChange={(event) => setDeposit(event.target.value)} placeholder="Valor que caiu" required />
            <button type="submit" className="h-11 rounded-xl bg-fg text-sm font-semibold text-white">
              Receber lote
            </button>
            <p className="sm:col-span-4 text-xs text-muted">
              {chosen.length} itens · previsto {money(expected)}
              {landed != null ? ` · glosa ${money(Math.max(0, Math.round((expected - landed) * 100) / 100))}` : ""}. A diferença fica registrada em cada consulta.
            </p>
          </form>
        ) : null}
      </section>
      {month ? (
        <section className="mb-4 overflow-hidden rounded-2xl border border-line">
          <div className="flex items-center justify-between bg-panel px-4 py-3">
            <h2 className="text-sm font-semibold text-fg">Contas fixas do mês</h2>
            <button type="button" onClick={() => openEditor({ kind: "bill", id: null })} className="text-sm text-fg">
              Nova
            </button>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {agenda.length === 0 ? (
                <tr>
                  <td className="px-4 py-4 text-muted">Nenhuma conta recorrente. O aluguel, o pró-labore e o restante entram aqui quando forem cadastrados.</td>
                </tr>
              ) : null}
              {agenda.map((bill) => (
                <tr key={bill.id} className="border-t border-line">
                  <td className="px-4 py-3 text-fg">Dia {bill.day}</td>
                  <td className="px-4 py-3 text-fg">{bill.description}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-fg">{money(bill.amount)}</td>
                  <td className="px-4 py-3 text-right">
                    {bill.launchedId ? (
                      <button type="button" onClick={() => openLaunch({ editId: bill.launchedId ?? undefined })} className="h-9 text-sm text-muted">
                        Lançada
                      </button>
                    ) : (
                      <button type="button" onClick={() => openLaunch({ preset: billPreset(bill) })} className="h-9 rounded-xl bg-mint px-3 text-sm font-semibold text-white">
                        Lançar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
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
              ["nota", "Sem nota"],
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
    subcategoryId: "",
    supplierId: "",
    receiptName: "",
    nf: "nao",
    billId: bill.id,
  };
}
