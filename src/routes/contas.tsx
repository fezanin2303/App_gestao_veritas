import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { TODAY, accountBalance, fiscalOf, money, periodMovements } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/contas")({ component: Contas });

function Contas() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const period = useFinance((state) => state.period);
  const openEditor = useFinance((state) => state.openEditor);
  const openLaunch = useFinance((state) => state.openLaunch);
  const view = periodMovements(movements, period);
  return (
    <Shell>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Nome, detalhe e saldo inicial são editáveis. Retiradas também saem daqui.</p>
        <button type="button" onClick={() => openEditor({ kind: "account", id: null })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink">
          Nova conta
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {accounts.map((account) => {
          const balance = accountBalance(account.id, movements, accounts);
          const flow = fiscalOf(view.filter((item) => item.accountId === account.id));
          return (
            <article key={account.id} className="rounded-2xl border border-line bg-panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">{account.detail}</p>
                  <h2 className="text-2xl text-fg">{account.name}</h2>
                </div>
                <button type="button" onClick={() => openEditor({ kind: "account", id: account.id })} className="h-11 rounded-xl border border-line px-3 text-sm">
                  Editar
                </button>
              </div>
              <p className={"mt-3 font-display text-3xl tabular-nums " + (balance < 0 ? "text-clay" : "text-fg")}>{money(balance)}</p>
              <p className="mt-1 text-sm text-muted">Inicial {money(account.opening)}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <p className="text-fg">{money(flow.entradas)}</p>
                <p className="text-clay">{money(flow.despesas)}</p>
                <p className="text-fg">{money(flow.retiradas)}</p>
              </div>
              <p className="mt-1 text-xs text-muted">entrou · contas · retiradas</p>
              <button
                type="button"
                className="mt-4 h-11 rounded-xl border border-line px-4 text-sm"
                onClick={() =>
                  openLaunch({
                    preset: {
                      mode: "out",
                      at: TODAY,
                      time: "09:00",
                      amount: "",
                      categoryId: "operacional",
                      methodId: account.id === "cx" ? "dinheiro" : "pix",
                      accountId: account.id,
                      centerId: "clinica",
                      description: "",
                      party: "",
                      serviceId: "",
                      payerId: "",
                      partnerId: "",
                      counterAccountId: "",
                      subcategoryId: "",
                      supplierId: "",
                      receiptName: "",
                      nf: "nao",
                      billId: "",
                    },
                  })
                }
              >
                Lançar nesta conta
              </button>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
