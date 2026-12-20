import { createFileRoute } from "@tanstack/react-router";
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

  return (
    <Shell>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => openEditor({ kind: "service", id: null })} className="h-11 rounded-xl border border-line px-3 text-sm">
          Novo serviço
        </button>
        <button type="button" onClick={() => openEditor({ kind: "payer", id: null })} className="h-11 rounded-xl border border-line px-3 text-sm">
          Novo convênio
        </button>
        <button type="button" onClick={() => openEditor({ kind: "rule", id: null })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white">
          Nova regra de preço
        </button>
      </div>
      <p className="mb-3 text-sm text-muted">Cada linha é o valor de um serviço para um convênio, a forma e a conta em que o dinheiro cai.</p>
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Serviço</th>
              <th className="px-4 py-3 font-medium">Convênio</th>
              <th className="px-4 py-3 font-medium">Forma</th>
              <th className="px-4 py-3 font-medium">Conta</th>
              <th className="px-4 py-3 text-right font-medium">Valor</th>
              <th className="px-4 py-3 text-right font-medium"> </th>
            </tr>
          </thead>
          <tbody>
            {rules.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-muted">
                  Nenhuma regra. Exemplo: consulta Unimed, PIX, conta do convênio, valor X.
                </td>
              </tr>
            ) : null}
            {rules.map((rule) => (
              <tr key={rule.id} className="border-t border-line">
                <td className="px-4 py-3 text-fg">{labelOf(services, rule.serviceId)}</td>
                <td className="px-4 py-3 text-fg">{labelOf(payers, rule.payerId)}</td>
                <td className="px-4 py-3 text-muted">{labelOf(methods, rule.methodId)}</td>
                <td className="px-4 py-3 text-muted">{labelOf(accounts, rule.accountId)}</td>
                <td className="px-4 py-3 text-right tabular-nums text-fg">{money(rule.amount)}</td>
                <td className="px-4 py-3 text-right">
                  <button type="button" className="h-9 px-2" onClick={() => openEditor({ kind: "rule", id: rule.id })}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="h-9 px-2"
                    onClick={() =>
                      openLaunch({
                        preset: {
                          mode: "in",
                          at: new Date().toISOString().slice(0, 10),
                          time: "08:00",
                          amount: formatMoneyInput(rule.amount),
                          categoryId: "",
                          methodId: rule.methodId,
                          accountId: rule.accountId,
                          centerId: "",
                          description: `${labelOf(services, rule.serviceId)} · ${labelOf(payers, rule.payerId)}`,
                          party: "",
                          serviceId: rule.serviceId,
                          payerId: rule.payerId,
                          partnerId: "",
                          counterAccountId: "",
                          subcategoryId: "",
                          supplierId: "",
                          receiptName: "",
                          nf: rule.methodId === "dinheiro" ? "pendente" : "emitida",
                          billId: "",
                        },
                      })
                    }
                  >
                    Lançar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}
