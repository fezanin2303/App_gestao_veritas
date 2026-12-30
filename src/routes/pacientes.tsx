import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { budgetTotal, labelOf, money, newId } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/pacientes")({ component: Pacientes });

function Pacientes() {
  const patients = useFinance((state) => state.patients);
  const budgets = useFinance((state) => state.budgets);
  const movements = useFinance((state) => state.movements);
  const columns = useFinance((state) => state.columns);
  const saveBudget = useFinance((state) => state.saveBudget);
  const sessions = useFinance((state) => state.sessions);
  const removePatient = useFinance((state) => state.removePatient);
  const savePatient = useFinance((state) => state.savePatient);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const needle = query.toLowerCase();
  const visible = patients.filter((item) => !needle || `${item.name} ${item.phone}`.toLowerCase().includes(needle));

  return (
    <Shell>
      <p className="mb-4 max-w-xl text-sm text-muted">A cliente junta o orçamento, a etapa do funil e o que entrou no caixa.</p>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar cliente" className="h-11 w-56 rounded-xl border border-line px-3 text-sm" />
      </div>
      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          savePatient({ id: newId("pac"), name: name.trim(), phone: phone.trim(), note: "" });
          setName("");
          setPhone("");
        }}
      >
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome" className="h-11 w-56 rounded-xl border border-line px-3 text-sm" required />
        <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Telefone" className="h-11 w-40 rounded-xl border border-line px-3 text-sm" />
        <button type="submit" className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white">
          Nova cliente
        </button>
      </form>
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {visible.length === 0 ? <li className="px-4 py-6 text-sm text-muted">Nenhuma cliente.</li> : null}
        {visible.map((patient) => {
          const hers = budgets.filter((item) => item.patientId === patient.id);
          const cash = movements.filter((item) => item.patientId === patient.id);
          return (
            <li key={patient.id}>
              <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-left" onClick={() => setOpen(open === patient.id ? null : patient.id)}>
                <span>
                  <span className="block text-sm font-semibold text-fg">{patient.name}</span>
                  <span className="text-xs text-muted">{patient.phone || "Sem telefone"} · {hers.length} orçamentos · {cash.length} lançamentos</span>
                </span>
              </button>
              {open === patient.id ? (
                <div className="space-y-2 px-4 pb-4 text-sm">
                  {hers.map((budget) => (
                    <div key={budget.id} className="rounded-xl bg-panel-2 px-3 py-2">
                      <p className="text-fg">{budget.lines.map((line) => line.label).filter(Boolean).join(", ") || "Procedimento"} · {labelOf(columns, budget.columnId)} · {money(budgetTotal(budget))}</p>
                      {sessions
                        .filter((session) => session.budgetId === budget.id)
                        .map((session) => (
                          <p key={session.id} className="text-xs text-muted">
                            {session.label} · {session.at || "sem data"} · {session.status}
                            {session.movementId ? " · no caixa" : ""}
                          </p>
                        ))}
                    </div>
                  ))}
                  {cash.map((item) => (
                    <p key={item.id} className="text-fg">
                      Caixa {item.at} · {item.description} · {money(item.amount)}
                    </p>
                  ))}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="h-10 rounded-xl bg-mint px-3 text-sm font-semibold text-white"
                      onClick={() => {
                        const columnId = [...columns].sort((a, b) => a.order - b.order)[0]?.id ?? "";
                        saveBudget({
                          id: newId("orc"),
                          patientId: patient.id,
                          at: new Date().toISOString().slice(0, 10),
                          columnId,
                          when: "",
                          time: "",
                          note: "",
                          lines: [{ id: newId("lin"), serviceId: "", label: "", amount: 0 }],
                          movementId: "",
                        });
                        void navigate({ to: "/orcamentos" });
                      }}
                    >
                      Novo procedimento
                    </button>
                    <button
                      type="button"
                      className="h-10 px-2 text-sm text-muted"
                      onClick={() => {
                        const error = removePatient(patient.id);
                        if (error) toast.error(error);
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}
