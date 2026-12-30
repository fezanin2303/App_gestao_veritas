import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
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
  const [query, setQuery] = useState("");
  const [buying, setBuying] = useState<string | null>(null);
  const [using, setUsing] = useState<string | null>(null);
  const needle = query.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const visible = items.filter((item) => !needle || `${item.name} ${item.group}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().includes(needle));
  const lows = items.filter((item) => stockQty(item.id, stockMoves) <= item.minQty).length;

  return (
    <Shell>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted">{items.length} itens · {lows} no mínimo ou abaixo</p>
        </div>
        <div className="flex gap-2">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar item" className="h-11 w-56 rounded-xl border border-line bg-panel px-3 text-sm" />
          <button type="button" onClick={() => openEditor({ kind: "item", id: null })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white">
            Novo item
          </button>
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 font-medium">Lote</th>
              <th className="px-4 py-3 font-medium">Validade</th>
              <th className="px-4 py-3 font-medium">Grupo</th>
              <th className="px-4 py-3 text-right font-medium">Quantidade</th>
              <th className="px-4 py-3 text-right font-medium">Mínimo</th>
              <th className="px-4 py-3 text-right font-medium">Custo</th>
              <th className="px-4 py-3 text-right font-medium"> </th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-muted">
                  Nenhum item. Cadastre medicamento, aplicação ou DIU.
                </td>
              </tr>
            ) : null}
            {visible.map((item) => {
              const qty = stockQty(item.id, stockMoves);
              const low = qty <= item.minQty;
              return (
                <Fragment key={item.id}>
                  <tr key={item.id} className="border-t border-line">
                    <td className="px-4 py-3 text-fg">{item.name}</td>
                    <td className="px-4 py-3 text-muted">{item.lot || "—"}</td>
                    <td className={"px-4 py-3 " + (item.expires && item.expires < TODAY ? "text-clay" : "text-muted")}>{item.expires || "—"}</td>
                    <td className="px-4 py-3 text-muted">{item.group}</td>
                    <td className={"px-4 py-3 text-right tabular-nums " + (low ? "text-clay" : "text-fg")}>
                      {qty} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted">{item.minQty}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-fg">{money(item.cost)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setUsing(using === item.id ? null : item.id)} className="h-9 px-2 text-fg">
                        {using === item.id ? "Cancelar" : "Usar"}
                      </button>
                      {using === item.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            adjustStock(item.id, -1, "Uso na sala", TODAY);
                            setUsing(null);
                            toast.success("Baixou 1 do estoque.");
                          }}
                          className="h-9 rounded-xl bg-mint px-3 text-sm font-semibold text-white"
                        >
                          Confirmar 1
                        </button>
                      ) : null}
                      <button type="button" onClick={() => setBuying(buying === item.id ? null : item.id)} className="h-9 px-2 text-fg">
                        Comprar
                      </button>
                      <button type="button" onClick={() => openEditor({ kind: "item", id: item.id })} className="h-9 px-2 text-fg">
                        Editar
                      </button>
                    </td>
                  </tr>
                  {buying === item.id ? (
                    <tr key={`${item.id}-buy`} className="border-t border-line bg-panel-2">
                      <td colSpan={6} className="px-4 py-3">
                        <BuyForm itemId={item.id} accounts={accounts} onBuy={buyStock} onClose={() => setBuying(null)} />
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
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
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const parsedQty = Number(qty.replace(",", "."));
        const parsedAmount = parseAmount(amount);
        if (!Number.isFinite(parsedQty) || parsedQty <= 0 || parsedAmount == null || !accountId) {
          toast.error(accountId ? "Informe quantidade e valor da compra." : "Cadastre uma conta antes de comprar.");
          return;
        }
        onBuy({ itemId, qty: parsedQty, amount: parsedAmount, accountId, at: TODAY });
        toast.success("Compra entrou no estoque e saiu do caixa.");
        onClose();
      }}
    >
      <input className="h-11 w-24 rounded-xl border border-line bg-white px-3 text-sm" value={qty} onChange={(event) => setQty(event.target.value)} aria-label="Quantidade" />
      <input className="h-11 w-32 rounded-xl border border-line bg-white px-3 text-sm" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Valor" aria-label="Valor" />
      <select className="h-11 rounded-xl border border-line bg-white px-3 text-sm" value={accountId} onChange={(event) => setAccountId(event.target.value)}>
        {accounts.length === 0 ? <option value="">Sem conta</option> : null}
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </select>
      <button type="submit" className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white">
        Lançar compra
      </button>
    </form>
  );
}
