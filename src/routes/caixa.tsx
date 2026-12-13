import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MovementList } from "@/components/movements";
import { Shell } from "@/components/shell";
import { labelOf, periodMovements, sorted } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/caixa")({ component: Caixa });

type Flow = "all" | "in" | "out" | "retirada" | "transferencia" | "cash";

function Caixa() {
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const period = useFinance((state) => state.period);
  const [flow, setFlow] = useState<Flow>("all");
  const [account, setAccount] = useState("all");
  const [query, setQuery] = useState("");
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
            <button key={id} type="button" onClick={() => setFlow(id)} className={"h-11 shrink-0 rounded-xl px-3 text-sm " + (flow === id ? "bg-panel-2 text-fg" : "text-muted")}>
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
      <p className="mb-3 text-sm text-muted">{items.length} lançamentos. Toque em Editar para alterar qualquer campo.</p>
      <MovementList items={items} empty="Nada encontrado com esses filtros." />
    </Shell>
  );
}
