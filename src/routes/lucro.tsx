import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { fiscalOf, money, partnerDraws, periodMovements, sorted, yearMovements } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/lucro")({ component: Lucro });

function Lucro() {
  const movements = useFinance((state) => state.movements);
  const partners = useFinance((state) => state.partners);
  const period = useFinance((state) => state.period);
  const openLaunch = useFinance((state) => state.openLaunch);
  const openEditor = useFinance((state) => state.openEditor);
  const year = fiscalOf(yearMovements(movements));
  const slice = fiscalOf(periodMovements(movements, period));
  const draws = partnerDraws(yearMovements(movements), partners, year.lucro);
  const over = year.retiradas > year.lucro;
  const history = sorted(movements.filter((item) => item.nature === "retirada")).slice(0, 12);

  return (
    <Shell>
      <section className={"rounded-2xl border p-5 " + (over ? "border-clay bg-panel" : "border-line bg-panel")}>
        <p className="text-sm text-muted">Ano 2026, em tempo real</p>
        <p className={"mt-2 font-display text-4xl tabular-nums " + (year.aposRetiradas < 0 ? "text-clay" : "text-mint")}>{money(year.aposRetiradas)}</p>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {over
            ? "As retiradas dos sócios já passaram do lucro depois das contas pagas. O que sobra no banco não é lucro distribuível."
            : "Ainda há lucro depois das contas e das retiradas."}
        </p>
      </section>
      <section className="mt-3 grid gap-3 md:grid-cols-4">
        <Card label="Receitas do ano" value={money(year.entradas)} tone="mint" />
        <Card label="Contas pagas" value={money(year.despesas)} tone="clay" />
        <Card label="Lucro após contas" value={money(year.lucro)} tone={year.lucro >= 0 ? "mint" : "clay"} />
        <Card label="Retiradas" value={money(year.retiradas)} tone="fg" />
      </section>
      <p className="mt-3 text-sm text-muted">
        No recorte do topo: lucro {money(slice.lucro)} e retiradas {money(slice.retiradas)}.
      </p>
      <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl text-fg">Sócios</h2>
          <button type="button" onClick={() => openEditor({ kind: "partner", id: null })} className="text-sm text-mint">
            Novo sócio
          </button>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {draws.map((partner) => (
            <li key={partner.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => openEditor({ kind: "partner", id: partner.id })} className="text-left">
                <span className="block text-sm text-fg">
                  {partner.name} · {partner.share}%
                </span>
                <span className="text-xs text-muted">
                  Cota sobre o lucro {money(partner.quota)} · já retirou {money(partner.taken)}
                </span>
              </button>
              <span className="flex items-center gap-3">
                <span className={"text-sm tabular-nums " + (partner.gap < 0 ? "text-clay" : "text-mint")}>
                  {partner.gap < 0 ? `${money(Math.abs(partner.gap))} acima da cota` : `${money(partner.gap)} dentro da cota`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    openLaunch({
                      preset: {
                        mode: "retirada",
                        at: "2026-12-10",
                        time: "16:00",
                        amount: "",
                        categoryId: "distribuicao",
                        methodId: "pix",
                        accountId: "bb",
                        centerId: "adm",
                        description: "Retirada de lucros",
                        party: partner.name,
                        serviceId: "",
                        payerId: "",
                        partnerId: partner.id,
                        counterAccountId: "",
                        nf: "nao",
                        billId: "",
                      },
                    })
                  }
                  className="h-11 rounded-xl bg-fg px-3 text-sm font-semibold text-ink"
                >
                  Retirar
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
        <h2 className="text-xl text-fg">Retiradas lançadas</h2>
        <ul className="mt-3 divide-y divide-line">
          {history.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => openLaunch({ editId: item.id })} className="flex w-full items-center justify-between gap-3 py-3 text-left">
                <span>
                  <span className="block text-sm text-fg">{item.party || item.description}</span>
                  <span className="text-xs text-mint">
                    Editar · {item.at.split("-").reverse().join("/")}
                  </span>
                </span>
                <span className="tabular-nums text-sm text-fg">− {money(item.amount)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone: "mint" | "clay" | "fg" }) {
  const color = tone === "mint" ? "text-mint" : tone === "clay" ? "text-clay" : "text-fg";
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={"mt-2 font-display text-2xl tabular-nums " + color}>{value}</p>
    </article>
  );
}
