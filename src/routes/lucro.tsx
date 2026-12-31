import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Shell } from "@/components/shell";
import { TODAY, fiscalOf, money, partnerDraws, periodMovements, sorted, yearMovements } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/lucro")({ component: Lucro });

function Lucro() {
  const movements = useFinance((state) => state.movements);
  const partners = useFinance((state) => state.partners);
  const accounts = useFinance((state) => state.accounts);
  const period = useFinance((state) => state.period);
  const openLaunch = useFinance((state) => state.openLaunch);
  const openEditor = useFinance((state) => state.openEditor);
  const closedThrough = useFinance((state) => state.closedThrough);
  const closeMonth = useFinance((state) => state.closeMonth);
  const reopenMonth = useFinance((state) => state.reopenMonth);
  const [ym, setYm] = useState(TODAY.slice(0, 7));
  const year = fiscalOf(yearMovements(movements));
  const slice = fiscalOf(periodMovements(movements, period));
  const draws = partnerDraws(yearMovements(movements), partners, year.lucro);
  const over = year.retiradas > year.lucro;
  const history = sorted(movements.filter((item) => item.nature === "retirada")).slice(0, 12);

  return (
    <Shell>
      <section className={"rounded-2xl border p-5 " + (over ? "border-clay bg-panel" : "border-line bg-panel")}>
        <p className="text-sm text-muted">Ano 2026, em tempo real</p>
        <p className={"mt-2 font-display text-4xl tabular-nums " + (year.aposRetiradas < 0 ? "text-clay" : "text-fg")}>{money(year.aposRetiradas)}</p>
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
      <section className="mt-3 flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-panel p-4">
        <label className="text-xs text-muted">
          Fechar mês
          <input className="mt-1 block h-11 rounded-xl border border-line px-3 text-sm text-fg" type="month" value={ym} onChange={(event) => setYm(event.target.value)} />
        </label>
        <button type="button" onClick={() => closeMonth(ym)} className="h-11 rounded-xl bg-fg px-4 text-sm font-semibold text-white">
          Fechar
        </button>
        {closedThrough ? (
          <button type="button" onClick={reopenMonth} className="h-11 rounded-xl border border-line px-4 text-sm">
            Reabrir
          </button>
        ) : null}
        <p className="w-full text-sm text-muted">{closedThrough ? `A secretária vê até ${closedThrough}, mas não altera.` : "Nenhum mês fechado. A secretária ainda pode corrigir lançamentos antigos."}</p>
      </section>
      <section className="mt-3 overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <h2 className="text-lg font-semibold text-fg">Sócios</h2>
          <button type="button" onClick={() => openEditor({ kind: "partner", id: null })} className="h-10 rounded-xl bg-mint px-3 text-sm font-semibold text-white">
            Novo sócio
          </button>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Sócio</th>
              <th className="px-4 py-3 text-right font-medium">Cota</th>
              <th className="px-4 py-3 text-right font-medium">Já retirou</th>
              <th className="px-4 py-3 text-right font-medium">Diferença</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {draws.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-muted">
                  Nenhum sócio. A cota só existe depois do cadastro.
                </td>
              </tr>
            ) : null}
            {draws.map((partner) => (
              <tr key={partner.id} className="border-t border-line">
                <td className="px-4 py-3">
                  <button type="button" onClick={() => openEditor({ kind: "partner", id: partner.id })} className="text-fg">
                    {partner.name} · {partner.share}%
                  </button>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-fg">{money(partner.quota)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-fg">{money(partner.taken)}</td>
                <td className={"px-4 py-3 text-right tabular-nums " + (partner.gap < 0 ? "text-clay" : "text-fg")}>
                  {partner.gap < 0 ? `${money(Math.abs(partner.gap))} acima` : money(partner.gap)}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      openLaunch({
                        preset: {
                          mode: "retirada",
                          at: TODAY,
                          time: "16:00",
                          amount: "",
                          categoryId: "",
                          methodId: "",
                          accountId: accounts[0]?.id ?? "",
                          centerId: "",
                          description: "Retirada de lucros",
                          party: partner.name,
                          serviceId: "",
                          payerId: "",
                          partnerId: partner.id,
                          counterAccountId: "",
                          subcategoryId: "",
                          supplierId: "",
                          receiptName: "",
                          nf: "nao",
                          billId: "",
                        },
                      })
                    }
                    className="h-9 rounded-xl bg-fg px-3 text-sm font-semibold text-white"
                  >
                    Retirar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="mt-3 overflow-hidden rounded-2xl border border-line bg-panel">
        <h2 className="px-5 py-4 text-lg font-semibold text-fg">Retiradas lançadas</h2>
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Data</th>
              <th className="px-4 py-3 font-medium">Sócio</th>
              <th className="px-4 py-3 text-right font-medium">Valor</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-muted">
                  Nenhuma retirada.
                </td>
              </tr>
            ) : null}
            {history.map((item) => (
              <tr key={item.id} className="border-t border-line">
                <td className="px-4 py-3 tabular-nums text-fg">{item.at.split("-").reverse().join("/")}</td>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => openLaunch({ editId: item.id })} className="text-fg">
                    {item.party || item.description}
                  </button>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-clay">− {money(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </Shell>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone: "mint" | "clay" | "fg" }) {
  const color = tone === "mint" ? "text-fg" : tone === "clay" ? "text-clay" : "text-fg";
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={"mt-2 font-display text-2xl tabular-nums " + color}>{value}</p>
    </article>
  );
}
