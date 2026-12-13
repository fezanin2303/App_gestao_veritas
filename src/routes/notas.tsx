import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { formatDay, money, periodMovements, sorted, type Movement, type NfStatus } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/notas")({ component: Notas });

function Notas() {
  const movements = useFinance((state) => state.movements);
  const period = useFinance((state) => state.period);
  const setNf = useFinance((state) => state.setNf);
  const openLaunch = useFinance((state) => state.openLaunch);
  const [onlyCash, setOnlyCash] = useState(true);
  const items = useMemo(() => sorted(periodMovements(movements, period)).filter((item) => item.direction === "in" && (!onlyCash || item.methodId === "dinheiro")), [movements, period, onlyCash]);
  const pendingSum = items.filter((item) => item.nf === "pendente").reduce((sum, item) => sum + item.amount, 0);

  return (
    <Shell>
      <section className="mb-4 grid gap-3 md:grid-cols-3">
        <article className="rounded-2xl border border-line bg-panel p-5 md:col-span-2">
          <p className="text-sm text-muted">Ainda sem nota</p>
          <p className="mt-2 font-display text-4xl tabular-nums text-clay">{money(pendingSum)}</p>
        </article>
        <button type="button" onClick={() => setOnlyCash((value) => !value)} className="rounded-2xl border border-line bg-panel p-5 text-sm text-fg">
          {onlyCash ? "Mostrando só espécie" : "Mostrando todas as entradas"}
        </button>
      </section>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id} className="rounded-2xl border border-line bg-panel p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => openLaunch({ editId: item.id })} className="text-left">
                <span className="block text-sm text-fg">{item.description}</span>
                <span className="text-xs text-mint">
                  Editar · {formatDay(item.at)} · {money(item.amount)}
                </span>
              </button>
              <div className="flex gap-2">
                <NfButton item={item} status="pendente" onPick={setNf} />
                <NfButton item={item} status="emitida" onPick={setNf} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

function NfButton({ item, status, onPick }: { item: Movement; status: NfStatus; onPick: (id: string, nf: NfStatus) => void }) {
  const active = item.nf === status;
  return (
    <button
      type="button"
      onClick={() => {
        onPick(item.id, status);
        toast.success(status === "emitida" ? "Nota marcada como emitida." : "Marcada como sem nota.");
      }}
      className={"h-11 rounded-xl px-3 text-sm " + (active ? (status === "emitida" ? "bg-mint text-mint-ink" : "bg-clay text-clay-ink") : "border border-line text-muted")}
    >
      {status === "emitida" ? "Nota ok" : "Sem nota"}
    </button>
  );
}
