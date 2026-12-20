import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Shell } from "@/components/shell";
import { formatDay, labelOf, money, periodMovements, sorted, type NfStatus } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/notas")({ component: Notas });

function Notas() {
  const movements = useFinance((state) => state.movements);
  const methods = useFinance((state) => state.methods);
  const period = useFinance((state) => state.period);
  const setNf = useFinance((state) => state.setNf);
  const openLaunch = useFinance((state) => state.openLaunch);
  const [onlyCash, setOnlyCash] = useState(false);
  const [onlyPending, setOnlyPending] = useState(true);
  const items = useMemo(
    () =>
      sorted(periodMovements(movements, period)).filter((item) => {
        if (item.direction !== "in" || item.nature === "transferencia") return false;
        if (onlyCash && item.methodId !== "dinheiro") return false;
        if (onlyPending && item.nf === "emitida") return false;
        return true;
      }),
    [movements, period, onlyCash, onlyPending],
  );
  const pendingSum = items.filter((item) => item.nf !== "emitida").reduce((sum, item) => sum + item.amount, 0);

  return (
    <Shell>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-muted">Espécie e demais entradas que ainda não foram declaradas em nota</p>
          <p className={"text-3xl font-semibold tabular-nums " + (pendingSum > 0 ? "text-clay" : "text-fg")}>{money(pendingSum)}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOnlyPending((value) => !value)} className={"h-11 rounded-xl px-3 text-sm " + (onlyPending ? "bg-mint text-white" : "border border-line text-fg")}>
            Só sem nota
          </button>
          <button type="button" onClick={() => setOnlyCash((value) => !value)} className={"h-11 rounded-xl px-3 text-sm " + (onlyCash ? "bg-fg text-white" : "border border-line text-fg")}>
            Só espécie
          </button>
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Data</th>
              <th className="px-4 py-3 font-medium">Entrada</th>
              <th className="px-4 py-3 font-medium">Forma</th>
              <th className="px-4 py-3 text-right font-medium">Valor</th>
              <th className="px-4 py-3 font-medium">Nota</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-muted">
                  Nenhuma entrada neste filtro.
                </td>
              </tr>
            ) : null}
            {items.map((item) => (
              <tr key={item.id} className="border-t border-line">
                <td className="px-4 py-3 tabular-nums text-fg">{formatDay(item.at)}</td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => openLaunch({ editId: item.id })} className="text-left text-fg">
                    {item.description}
                  </button>
                </td>
                <td className="px-4 py-3 text-muted">{labelOf(methods, item.methodId)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-fg">{money(item.amount)}</td>
                <td className="px-4 py-3">
                  <select
                    value={item.nf}
                    onChange={(event) => setNf(item.id, event.target.value as NfStatus)}
                    className="h-10 rounded-xl border border-line bg-white px-2 text-sm"
                  >
                    <option value="nao">Não se aplica</option>
                    <option value="pendente">Sem nota</option>
                    <option value="emitida">Emitida</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
