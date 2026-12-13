import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { TODAY, money, parseAmount, stockQty } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/inventario")({ component: Inventario });

function Inventario() {
  const items = useFinance((state) => state.items);
  const stockMoves = useFinance((state) => state.stockMoves);
  const accounts = useFinance((state) => state.accounts);
  const openEditor = useFinance((state) => state.openEditor);
  const adjustStock = useFinance((state) => state.adjustStock);
  const buyStock = useFinance((state) => state.buyStock);
  const [group, setGroup] = useState("Todos");
  const [active, setActive] = useState<string | null>(null);
  const groups = ["Todos", ...new Set(items.map((item) => item.group))];
  const visible = items.filter((item) => group === "Todos" || item.group === group);
  const lows = items.filter((item) => stockQty(item.id, stockMoves) <= item.minQty).length;

  return (
    <Shell>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-sm text-muted">
          Estoque de uso na sala: medicamentos, itens de aplicação e DIU. {lows} {lows === 1 ? "item está" : "itens estão"} no mínimo ou abaixo.
        </p>
        <button type="button" onClick={() => openEditor({ kind: "item", id: null })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink">
          Novo item
        </button>
      </div>
      <div className="mb-4 flex gap-1 overflow-x-auto">
        {groups.map((name) => (
          <button key={name} type="button" onClick={() => setGroup(name)} className={"h-11 shrink-0 rounded-xl px-3 text-sm " + (group === name ? "bg-panel-2 text-fg" : "text-muted")}>
            {name}
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {visible.map((item) => {
          const qty = stockQty(item.id, stockMoves);
          const low = qty <= item.minQty;
          return (
            <article key={item.id} className="rounded-2xl border border-line bg-panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">{item.group}</p>
                  <h2 className="text-2xl text-fg">{item.name}</h2>
                </div>
                <button type="button" onClick={() => openEditor({ kind: "item", id: item.id })} className="h-11 rounded-xl border border-line px-3 text-sm">
                  Editar
                </button>
              </div>
              <p className={"mt-3 font-display text-3xl tabular-nums " + (low ? "text-clay" : "text-fg")}>
                {qty} <span className="text-lg text-muted">{item.unit}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                Mínimo {item.minQty} · custo {money(item.cost)}
                {low ? " · repor" : ""}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => adjustStock(item.id, -1, "Uso na sala", TODAY)} className="h-11 rounded-xl border border-line px-3 text-sm">
                  Usar 1
                </button>
                <button type="button" onClick={() => setActive(active === item.id ? null : item.id)} className="h-11 rounded-xl bg-panel-2 px-3 text-sm">
                  Comprar
                </button>
              </div>
              {active === item.id ? <BuyForm itemId={item.id} accounts={accounts} onBuy={buyStock} onClose={() => setActive(null)} /> : null}
            </article>
          );
        })}
      </div>
    </Shell>
  );
}

function BuyForm({
  itemId,
  accounts,
  onBuy,
  onClose,
}: {
  itemId: string;
  accounts: Array<{ id: string; name: string }>;
  onBuy: (input: { itemId: string; qty: number; amount: number; accountId: string; at: string }) => void;
  onClose: () => void;
}) {
  const [qty, setQty] = useState("1");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  return (
    <form
      className="mt-4 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const parsedQty = Number(qty.replace(",", "."));
        const parsedAmount = parseAmount(amount);
        if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedAmount == null) {
          toast.error("Informe quantidade e valor da compra.");
          return;
        }
        onBuy({ itemId, qty: parsedQty, amount: parsedAmount, accountId, at: TODAY });
        toast.success("Compra entrou no estoque e saiu do caixa.");
        onClose();
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <input className="h-11 rounded-xl border border-line bg-ink px-3 text-sm" value={qty} onChange={(event) => setQty(event.target.value)} aria-label="Quantidade" />
        <input className="h-11 rounded-xl border border-line bg-ink px-3 text-sm" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Valor" aria-label="Valor" />
      </div>
      <select className="h-11 rounded-xl border border-line bg-ink px-3 text-sm" value={accountId} onChange={(event) => setAccountId(event.target.value)}>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </select>
      <button type="submit" className="h-11 rounded-xl bg-mint text-sm font-semibold text-mint-ink">
        Lançar compra
      </button>
    </form>
  );
}
