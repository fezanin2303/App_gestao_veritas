import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Shell } from "@/components/shell";
import { formatMoneyInput, labelOf, money } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/servicos")({ component: Servicos });

function Servicos() {
  const services = useFinance((state) => state.services);
  const payers = useFinance((state) => state.payers);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const rules = useFinance((state) => state.rules);
  const openLaunch = useFinance((state) => state.openLaunch);
  const openEditor = useFinance((state) => state.openEditor);
  const [payer, setPayer] = useState("all");
  const visible = rules.filter((rule) => payer === "all" || rule.payerId === payer);
  return (
    <Shell>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => openEditor({ kind: "service", id: null })} className="h-11 rounded-xl border border-line px-3 text-sm">
          Novo serviço
        </button>
        <button type="button" onClick={() => openEditor({ kind: "payer", id: null })} className="h-11 rounded-xl border border-line px-3 text-sm">
          Novo convênio
        </button>
        <button type="button" onClick={() => openEditor({ kind: "rule", id: null })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink">
          Nova regra
        </button>
      </div>
      <div className="mb-4 flex gap-1 overflow-x-auto">
        <Filter id="all" current={payer} onPick={setPayer} label="Todos" />
        {payers.map((item) => (
          <Filter key={item.id} id={item.id} current={payer} onPick={setPayer} label={item.name} />
        ))}
      </div>
      <div className="grid gap-3">
        {services.map((service) => {
          const rows = visible.filter((rule) => rule.serviceId === service.id);
          if (rows.length === 0) return null;
          return (
            <article key={service.id} className="rounded-2xl border border-line bg-panel p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl text-fg">{service.name}</h2>
                <button type="button" onClick={() => openEditor({ kind: "service", id: service.id })} className="text-sm text-mint">
                  Editar
                </button>
              </div>
              <ul className="mt-3 divide-y divide-line">
                {rows.map((rule) => (
                  <li key={rule.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm text-fg">
                      {labelOf(payers, rule.payerId)} · {labelOf(methods, rule.methodId)} · {labelOf(accounts, rule.accountId)}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums text-mint">{money(rule.amount)}</span>
                      <button type="button" className="h-11 rounded-xl border border-line px-3 text-sm" onClick={() => openEditor({ kind: "rule", id: rule.id })}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="h-11 rounded-xl bg-panel-2 px-3 text-sm"
                        onClick={() =>
                          openLaunch({
                            preset: {
                              mode: "in",
                              at: "2026-12-10",
                              time: "08:00",
                              amount: formatMoneyInput(rule.amount),
                              categoryId: service.id === "usg" ? "exames" : service.id === "prenatal" ? "procedimentos" : "consultas",
                              methodId: rule.methodId,
                              accountId: rule.accountId,
                              centerId: "clinica",
                              description: `${service.name} · ${labelOf(payers, rule.payerId)}`,
                              party: "",
                              serviceId: rule.serviceId,
                              payerId: rule.payerId,
                              partnerId: "",
                              counterAccountId: "",
                              nf: rule.methodId === "dinheiro" ? "pendente" : "emitida",
                              billId: "",
                            },
                          })
                        }
                      >
                        Usar
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}

function Filter({ id, current, onPick, label }: { id: string; current: string; onPick: (id: string) => void; label: string }) {
  return (
    <button type="button" onClick={() => onPick(id)} className={"h-11 shrink-0 rounded-xl px-3 text-sm " + (current === id ? "bg-panel-2 text-fg" : "text-muted")}>
      {label}
    </button>
  );
}
