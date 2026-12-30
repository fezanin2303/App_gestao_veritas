import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { budgetTotal, formatMoneyInput, labelOf, money, newId, parseAmount, type Budget, type BudgetLine, type ColumnTone, type FunnelColumn } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/orcamentos")({ component: Orcamentos });

function Orcamentos() {
  const columns = useFinance((state) => state.columns);
  const budgets = useFinance((state) => state.budgets);
  const patients = useFinance((state) => state.patients);
  const services = useFinance((state) => state.services);
  const saveBudget = useFinance((state) => state.saveBudget);
  const moveBudget = useFinance((state) => state.moveBudget);
  const removeBudget = useFinance((state) => state.removeBudget);
  const saveColumn = useFinance((state) => state.saveColumn);
  const removeColumn = useFinance((state) => state.removeColumn);
  const savePatient = useFinance((state) => state.savePatient);
  const openLaunch = useFinance((state) => state.openLaunch);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [printing, setPrinting] = useState<Budget | null>(null);
  const [columnName, setColumnName] = useState("");
  const ordered = [...columns].sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (!printing) return;
    const timer = window.setTimeout(() => window.print(), 60);
    return () => window.clearTimeout(timer);
  }, [printing]);

  function go(budget: Budget, tone: ColumnTone) {
    const target = ordered.find((column) => column.tone === tone);
    if (!target) {
      toast.error("Crie uma coluna para esta etapa.");
      return;
    }
    moveBudget(budget.id, target.id);
  }

  return (
    <Shell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">A mesma cliente sai do orçamento, passa pelo contato e, se fechar, vira agendamento e depois caixa. O preço é o dela, não o da tabela.</p>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: newId("orc"),
              patientId: patients[0]?.id ?? "",
              at: new Date().toISOString().slice(0, 10),
              columnId: ordered[0]?.id ?? "",
              when: "",
              time: "",
              note: "",
              lines: [{ id: newId("lin"), serviceId: services[0]?.id ?? "", label: services[0]?.name ?? "", amount: 0 }],
              movementId: "",
            })
          }
          className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white"
        >
          Novo orçamento
        </button>
      </div>
      {editing ? (
        <BudgetForm
          budget={editing}
          onClose={() => setEditing(null)}
          onSave={(budget, patientName, phone) => {
            let patientId = budget.patientId;
            if (!patientId && patientName.trim()) {
              patientId = newId("pac");
              savePatient({ id: patientId, name: patientName.trim(), phone, note: "" });
            }
            if (!patientId) {
              toast.error("Escolha ou crie a cliente.");
              return;
            }
            if (budget.lines.length === 0) {
              toast.error("Inclua ao menos um serviço.");
              return;
            }
            saveBudget({ ...budget, patientId });
            setEditing(null);
          }}
        />
      ) : null}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {ordered.map((column) => (
          <section key={column.id} className="w-72 shrink-0 rounded-2xl border border-line bg-panel-2">
            <header className="flex items-center justify-between px-3 py-3">
              <h2 className="text-sm font-semibold text-fg">{column.name}</h2>
              <button
                type="button"
                className="text-xs text-muted"
                onClick={() => {
                  const error = removeColumn(column.id);
                  if (error) toast.error(error);
                }}
              >
                Excluir
              </button>
            </header>
            <div className="space-y-2 px-2 pb-3">
              {budgets
                .filter((item) => item.columnId === column.id)
                .map((budget) => (
                  <article key={budget.id} className="rounded-xl border border-line bg-white p-3">
                    <p className="text-sm font-semibold text-fg">{budget.lines.map((line) => line.label).filter(Boolean).join(", ") || "Procedimento"}</p>
                    <p className="text-xs text-muted">{labelOf(patients, budget.patientId)}</p>
                    <p className="mt-1 text-sm tabular-nums text-fg">{money(budgetTotal(budget))}</p>
                    <ul className="mt-2 space-y-1">
                      {budget.lines.map((line) => (
                        <li key={line.id} className="text-xs text-muted">
                          {line.label || labelOf(services, line.serviceId)} · {money(line.amount)}
                        </li>
                      ))}
                    </ul>
                    <Sessions budget={budget} />
                    {column.tone === "won" ? (
                      <p className="mt-2 text-xs text-muted">{budget.when ? `Agendada ${budget.when} ${budget.time}` : "Sem data"}</p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-1">
                      <button type="button" className="h-8 rounded-lg border border-line px-2 text-xs" onClick={() => setEditing(budget)}>
                        Editar
                      </button>
                      <button type="button" className="h-8 rounded-lg border border-line px-2 text-xs" onClick={() => setPrinting(budget)}>
                        PDF
                      </button>
                      {column.tone === "open" && column.id === ordered.find((item) => item.tone === "open")?.id ? (
                        <button
                          type="button"
                          className="h-8 rounded-lg bg-fg px-2 text-xs text-white"
                          onClick={() => {
                            const next = ordered.find((item) => item.tone === "open" && item.id !== column.id);
                            if (next) moveBudget(budget.id, next.id);
                          }}
                        >
                          Primeiro contato
                        </button>
                      ) : null}
                      {column.tone === "open" && column.id !== ordered.find((item) => item.tone === "open")?.id ? (
                        <>
                          <button type="button" className="h-8 rounded-lg bg-mint px-2 text-xs text-white" onClick={() => go(budget, "won")}>
                            Fechou
                          </button>
                          <button type="button" className="h-8 rounded-lg border border-line px-2 text-xs" onClick={() => go(budget, "wait")}>
                            Não fechou
                          </button>
                        </>
                      ) : null}
                      {column.tone === "wait" ? (
                        <>
                          <button type="button" className="h-8 rounded-lg bg-mint px-2 text-xs text-white" onClick={() => go(budget, "won")}>
                            Fechou
                          </button>
                          <button type="button" className="h-8 rounded-lg border border-line px-2 text-xs" onClick={() => go(budget, "lost")}>
                            Desistiu
                          </button>
                        </>
                      ) : null}
                      {column.tone === "won" ? (
                        <button type="button" className="h-8 rounded-lg bg-mint px-2 text-xs text-white" onClick={() => go(budget, "done")}>
                          Realizado
                        </button>
                      ) : null}
                      {column.tone === "done" && !budget.movementId ? (
                        <button
                          type="button"
                          className="h-8 rounded-lg bg-mint px-2 text-xs text-white"
                          onClick={() => {
                            const patient = patients.find((item) => item.id === budget.patientId);
                            openLaunch({
                              preset: {
                                mode: "in",
                                at: budget.when || new Date().toISOString().slice(0, 10),
                                time: budget.time || "08:00",
                                amount: formatMoneyInput(budgetTotal(budget)),
                                billed: formatMoneyInput(budgetTotal(budget)),
                                categoryId: "",
                                methodId: "",
                                accountId: "",
                                centerId: "",
                                description: `${budget.lines.map((line) => line.label).filter(Boolean).join(", ")} · ${patient?.name ?? ""}`,
                                party: patient?.name ?? "",
                                serviceId: budget.lines[0]?.serviceId ?? "",
                                payerId: "",
                                partnerId: "",
                                counterAccountId: "",
                                subcategoryId: "",
                                supplierId: "",
                                receiptName: "",
                                nf: "pendente",
                                billId: "",
                                patientId: budget.patientId,
                                budgetId: budget.id,
                                nfNumber: "",
                              },
                            });
                          }}
                        >
                          Lançar no caixa
                        </button>
                      ) : null}
                      {column.tone === "lost" ? (
                        <button type="button" className="h-8 rounded-lg border border-line px-2 text-xs" onClick={() => moveBudget(budget.id, ordered[0]?.id ?? column.id)}>
                          Reabrir
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="h-8 rounded-lg px-2 text-xs text-muted"
                        onClick={() => {
                          removeBudget(budget.id);
                        }}
                      >
                        Excluir
                      </button>
                    </div>
                    <label className="mt-2 block text-xs text-muted">
                      Mover
                      <select className="mt-1 h-9 w-full rounded-lg border border-line px-2 text-sm text-fg" value={budget.columnId} onChange={(event) => moveBudget(budget.id, event.target.value)}>
                        {ordered.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </article>
                ))}
            </div>
          </section>
        ))}
      </div>
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!columnName.trim()) return;
          const column: FunnelColumn = { id: newId("col"), name: columnName.trim(), order: ordered.length + 1, tone: "wait" };
          saveColumn(column);
          setColumnName("");
        }}
      >
        <input value={columnName} onChange={(event) => setColumnName(event.target.value)} placeholder="Nova coluna do funil" className="h-11 w-64 rounded-xl border border-line px-3 text-sm" />
        <select
          className="h-11 rounded-xl border border-line px-3 text-sm"
          onChange={(event) => {
            const tone = event.target.value as ColumnTone;
            if (!columnName.trim()) return;
            saveColumn({ id: newId("col"), name: columnName.trim(), order: ordered.length + 1, tone });
            setColumnName("");
            event.target.value = "wait";
          }}
          defaultValue="wait"
        >
          <option value="wait">Etapa de espera</option>
          <option value="open">Contato</option>
          <option value="won">Agendamento</option>
          <option value="done">Realizado</option>
          <option value="lost">Perdido</option>
        </select>
      </form>
      {printing ? <PrintSheet budget={printing} onClose={() => setPrinting(null)} /> : null}
    </Shell>
  );
}

function Sessions({ budget }: { budget: Budget }) {
  const sessions = useFinance((state) => state.sessions.filter((item) => item.budgetId === budget.id));
  const patients = useFinance((state) => state.patients);
  const saveSession = useFinance((state) => state.saveSession);
  const removeSession = useFinance((state) => state.removeSession);
  const openLaunch = useFinance((state) => state.openLaunch);
  const [label, setLabel] = useState("");
  const [at, setAt] = useState("");
  const [amount, setAmount] = useState("");
  const patient = labelOf(patients, budget.patientId);
  return (
    <div className="mt-3 border-t border-line pt-2">
      <p className="text-xs font-semibold text-fg">Sessões deste procedimento</p>
      {sessions.length === 0 ? <p className="mt-1 text-xs text-muted">Nenhuma. O mesmo procedimento pode ter várias etapas.</p> : null}
      <ul className="mt-1 space-y-1">
        {sessions.map((session) => (
          <li key={session.id} className="text-xs text-muted">
            {session.label} · {session.at || "sem data"} {session.time} · {money(session.amount)} · {session.status}
            {session.movementId ? (
              <span> · no caixa</span>
            ) : (
              <button
                type="button"
                className="ml-2 text-fg"
                onClick={() =>
                  openLaunch({
                    preset: {
                      mode: "in",
                      at: session.at || new Date().toISOString().slice(0, 10),
                      time: session.time || "08:00",
                      amount: formatMoneyInput(session.amount || budgetTotal(budget)),
                      billed: formatMoneyInput(session.amount || budgetTotal(budget)),
                      categoryId: "",
                      methodId: "",
                      accountId: "",
                      centerId: "",
                      description: `${session.label} · ${budget.lines.map((line) => line.label).filter(Boolean).join(", ")} · ${patient}`,
                      party: patient,
                      serviceId: budget.lines[0]?.serviceId ?? "",
                      payerId: "",
                      partnerId: "",
                      counterAccountId: "",
                      subcategoryId: "",
                      supplierId: "",
                      receiptName: "",
                      nf: "pendente",
                      billId: "",
                      patientId: budget.patientId,
                      budgetId: budget.id,
                      sessionId: session.id,
                      nfNumber: "",
                    },
                  })
                }
              >
                Lançar sessão
              </button>
            )}
            {session.movementId ? null : (
              <button
                type="button"
                className="ml-2"
                onClick={() => {
                  const error = removeSession(session.id);
                  if (error) toast.error(error);
                }}
              >
                Tirar
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-2 space-y-1"
        onSubmit={(event) => {
          event.preventDefault();
          saveSession({
            id: newId("ses"),
            budgetId: budget.id,
            patientId: budget.patientId,
            label: label.trim() || `Sessão ${sessions.length + 1}`,
            at,
            time: "08:00",
            status: "agendada",
            amount: parseAmount(amount) ?? 0,
            movementId: "",
          });
          setLabel("");
          setAt("");
          setAmount("");
        }}
      >
        <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder={`Sessão ${sessions.length + 1}`} className="h-9 w-full rounded-lg border border-line px-2 text-xs" />
        <div className="flex gap-1">
          <input type="date" value={at} onChange={(event) => setAt(event.target.value)} className="h-9 flex-1 rounded-lg border border-line px-2 text-xs" />
          <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" placeholder="Valor" className="h-9 w-20 rounded-lg border border-line px-2 text-xs" />
        </div>
        <button type="submit" className="h-8 rounded-lg bg-fg px-2 text-xs text-white">
          Nova sessão
        </button>
      </form>
    </div>
  );
}

function BudgetForm({ budget, onClose, onSave }: { budget: Budget; onClose: () => void; onSave: (budget: Budget, patientName: string, phone: string) => void }) {
  const patients = useFinance((state) => state.patients);
  const services = useFinance((state) => state.services);
  const moveBudget = useFinance((state) => state.moveBudget);
  const [draft, setDraft] = useState(budget);
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const field = "h-11 w-full rounded-xl border border-line bg-white px-3 text-sm";
  function setLine(id: string, patch: Partial<BudgetLine>) {
    setDraft({ ...draft, lines: draft.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)) });
  }
  return (
    <form
      className="mb-4 rounded-2xl border border-line bg-panel p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft, patientName, phone);
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs text-muted">
          Cliente
          <select className={field} value={draft.patientId} onChange={(event) => setDraft({ ...draft, patientId: event.target.value })}>
            <option value="">Nova cliente</option>
            {patients.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {draft.patientId ? null : (
          <>
            <input className={field} value={patientName} onChange={(event) => setPatientName(event.target.value)} placeholder="Nome da cliente" />
            <input className={field} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Telefone" />
          </>
        )}
        <label className="text-xs text-muted">
          Data do procedimento
          <input className={field} type="date" value={draft.when} onChange={(event) => setDraft({ ...draft, when: event.target.value })} />
        </label>
      </div>
      <div className="mt-3 space-y-2">
        {draft.lines.map((line) => (
          <div key={line.id} className="grid gap-2 md:grid-cols-[1fr_1fr_8rem_auto]">
            <select
              className={field}
              value={line.serviceId}
              onChange={(event) => {
                const service = services.find((item) => item.id === event.target.value);
                setLine(line.id, { serviceId: event.target.value, label: line.label || service?.name || "" });
              }}
            >
              <option value="">Serviço</option>
              {services.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <input className={field} value={line.label} onChange={(event) => setLine(line.id, { label: event.target.value })} placeholder="Nome neste orçamento, ex. Labioplastia" />
            <input className={field} inputMode="decimal" value={line.amount ? formatMoneyInput(line.amount) : ""} onChange={(event) => setLine(line.id, { amount: parseAmount(event.target.value) ?? 0 })} placeholder="Valor dela" />
            <button type="button" className="h-11 px-2 text-sm text-muted" onClick={() => setDraft({ ...draft, lines: draft.lines.filter((item) => item.id !== line.id) })}>
              Tirar
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="mt-2 text-sm text-fg" onClick={() => setDraft({ ...draft, lines: [...draft.lines, { id: newId("lin"), serviceId: "", label: "", amount: 0 }] })}>
        Mais um serviço
      </button>
      <textarea className="mt-3 h-20 w-full rounded-xl border border-line px-3 py-2 text-sm" value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} placeholder="Observação para a cliente" />
      <div className="mt-3 flex gap-2">
        <button type="submit" className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white">
          Salvar orçamento
        </button>
        <button type="button" className="h-11 rounded-xl border border-line px-4 text-sm" onClick={onClose}>
          Cancelar
        </button>
        {draft.when ? (
          <button
            type="button"
            className="h-11 rounded-xl border border-line px-4 text-sm"
            onClick={() => {
              onSave(draft, patientName, phone);
              moveBudget(draft.id, useFinance.getState().columns.find((item) => item.tone === "won")?.id ?? draft.columnId, draft.when, draft.time);
            }}
          >
            Salvar e agendar
          </button>
        ) : null}
      </div>
    </form>
  );
}

function PrintSheet({ budget, onClose }: { budget: Budget; onClose: () => void }) {
  const patients = useFinance((state) => state.patients);
  const patient = patients.find((item) => item.id === budget.patientId);
  return (
    <div className="print-sheet fixed inset-0 z-50 overflow-auto bg-white p-8 text-black">
      <div className="mx-auto max-w-2xl">
        <img src="/logo-vanessa.svg" alt="Vanessa Klein" className="h-14" />
        <h1 className="mt-6 text-3xl">Orçamento</h1>
        <p className="mt-2 text-sm">Cliente: {patient?.name ?? "—"}</p>
        {patient?.phone ? <p className="text-sm">Telefone: {patient.phone}</p> : null}
        <p className="text-sm">Data: {budget.at}</p>
        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b border-black text-left">
              <th className="py-2 font-medium">Serviço</th>
              <th className="py-2 text-right font-medium">Valor</th>
            </tr>
          </thead>
          <tbody>
            {budget.lines.map((line) => (
              <tr key={line.id} className="border-b border-neutral-300">
                <td className="py-2">{line.label}</td>
                <td className="py-2 text-right tabular-nums">{money(line.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-right text-xl font-semibold">Total {money(budgetTotal(budget))}</p>
        {budget.note ? <p className="mt-4 text-sm">{budget.note}</p> : null}
        <p className="mt-8 text-xs">Consultório Vanessa Klein. Este valor é desta cliente e não vale como tabela.</p>
        <button type="button" className="mt-6 h-11 rounded-xl border border-black px-4 text-sm print:hidden" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
}
