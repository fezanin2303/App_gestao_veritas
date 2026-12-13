import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { fiscalOf, money } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/mes")({ component: Mes });

const MONTHS = [
  { id: "2026-10", name: "Outubro" },
  { id: "2026-11", name: "Novembro" },
  { id: "2026-12", name: "Dezembro" },
];

function Mes() {
  const movements = useFinance((state) => state.movements);
  const setPeriod = useFinance((state) => state.setPeriod);
  return (
    <Shell>
      <div className="grid gap-3 lg:grid-cols-3">
        {MONTHS.map((month) => {
          const flow = fiscalOf(movements.filter((item) => item.at.startsWith(month.id)));
          return (
            <article key={month.id} className="rounded-2xl border border-line bg-panel p-5">
              <h2 className="text-2xl text-fg">{month.name}</h2>
              <p className={"mt-4 font-display text-3xl tabular-nums " + (flow.aposRetiradas >= 0 ? "text-mint" : "text-clay")}>{money(flow.aposRetiradas)}</p>
              <p className="mt-1 text-xs text-muted">Depois das contas e das retiradas</p>
              <dl className="mt-4 space-y-2 text-sm">
                <Line label="Lucro após contas" value={money(flow.lucro)} />
                <Line label="Retiradas" value={money(flow.retiradas)} />
                <Line label="Contas pagas" value={money(flow.despesas)} />
              </dl>
              <button type="button" className="mt-4 h-11 text-sm text-mint" onClick={() => setPeriod(month.id === "2026-11" ? "anterior" : month.id === "2026-12" ? "mes" : "tri")}>
                Ver no painel
              </button>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums text-fg">{value}</dd>
    </div>
  );
}
