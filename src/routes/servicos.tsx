import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { formatMoneyInput, money, newId, parseAmount, type Named, type Rule } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export const Route = createFileRoute("/servicos")({ component: Servicos });

function Servicos() {
  const services = useFinance((state) => state.services);
  const payers = useFinance((state) => state.payers);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const rules = useFinance((state) => state.rules);
  const saveRule = useFinance((state) => state.saveRule);
  const removeRule = useFinance((state) => state.removeRule);
  const openEditor = useFinance((state) => state.openEditor);
  const openLaunch = useFinance((state) => state.openLaunch);

  return (
    <Shell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">O plano guarda a conta, a forma e o preço de cada serviço. Não repita isso em toda consulta.</p>
        <button type="button" onClick={() => openEditor({ kind: "payer", id: null })} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white">
          Novo plano
        </button>
      </div>
      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <NameList title="Serviços" items={services} />
        <PlanList />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-3 font-medium">Serviço</th>
              <th className="px-3 py-3 font-medium">Convênio</th>
              <th className="px-3 py-3 font-medium">Forma</th>
              <th className="px-3 py-3 font-medium">Conta que recebe</th>
              <th className="px-3 py-3 text-right font-medium">Valor</th>
              <th className="px-3 py-3 text-right font-medium"> </th>
            </tr>
          </thead>
          <tbody>
            {rules.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-muted">
                  Nenhuma regra. Exemplo: consulta, Unimed, transferência, conta do convênio, 180,00.
                </td>
              </tr>
            ) : null}
            {rules.map((rule) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                services={services}
                payers={payers}
                methods={methods}
                accounts={accounts}
                onChange={(next) => saveRule(next)}
                onRemove={() => removeRule(rule.id)}
                onLaunch={() =>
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
                      description: `${services.find((item) => item.id === rule.serviceId)?.name ?? "Serviço"} · ${payers.find((item) => item.id === rule.payerId)?.name ?? "Convênio"}`,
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
              />
            ))}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

function NameList({ title, items }: { title: string; items: Named[] }) {
  const saveNamed = useFinance((state) => state.saveNamed);
  const removeNamed = useFinance((state) => state.removeNamed);
  const [name, setName] = useState("");
  return (
    <section className="rounded-2xl border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      <ul className="mt-3 divide-y divide-line">
        {items.length === 0 ? <li className="py-2 text-sm text-muted">Nenhum.</li> : null}
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 py-2">
            <input
              className="h-10 flex-1 rounded-xl border border-line bg-white px-3 text-sm"
              defaultValue={item.name}
              onBlur={(event) => {
                const next = event.target.value.trim();
                if (next && next !== item.name) saveNamed("services", { id: item.id, name: next });
              }}
            />
            <button
              type="button"
              className="h-10 px-2 text-sm text-muted"
              onClick={() => {
                const error = removeNamed("services", item.id);
                if (error) toast.error(error);
              }}
            >
              Excluir
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          saveNamed("services", { id: newId("srv"), name: name.trim() });
          setName("");
        }}
      >
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Novo serviço" className="h-10 flex-1 rounded-xl border border-line bg-white px-3 text-sm" />
        <button type="submit" className="h-10 rounded-xl bg-fg px-3 text-sm font-semibold text-white">
          Criar
        </button>
      </form>
    </section>
  );
}

function PlanList() {
  const payers = useFinance((state) => state.payers);
  const openEditor = useFinance((state) => state.openEditor);
  const removePayer = useFinance((state) => state.removePayer);
  return (
    <section className="rounded-2xl border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold text-fg">Planos</h2>
      <ul className="mt-3 divide-y divide-line">
        {payers.length === 0 ? <li className="py-2 text-sm text-muted">Nenhum. O plano leva conta, forma e a tabela de preços.</li> : null}
        {payers.map((item) => (
          <li key={item.id} className="flex items-center gap-2 py-2">
            <button type="button" onClick={() => openEditor({ kind: "payer", id: item.id })} className="h-10 flex-1 rounded-xl px-3 text-left text-sm text-fg">
              {item.name}
            </button>
            <button
              type="button"
              className="h-10 px-2 text-sm text-muted"
              onClick={() => {
                const error = removePayer(item.id);
                if (error) toast.error(error);
              }}
            >
              Excluir
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RuleRow({
  rule,
  services,
  payers,
  methods,
  accounts,
  onChange,
  onRemove,
  onLaunch,
}: {
  rule: Rule;
  services: Named[];
  payers: Named[];
  methods: Named[];
  accounts: Array<{ id: string; name: string }>;
  onChange: (rule: Rule) => void;
  onRemove: () => void;
  onLaunch: () => void;
}) {
  const [amount, setAmount] = useState(formatMoneyInput(rule.amount));
  const select = "h-10 w-full rounded-xl border border-line bg-white px-2 text-sm";
  return (
    <tr className="border-t border-line">
      <td className="px-3 py-2">
        <select className={select} value={rule.serviceId} onChange={(event) => onChange({ ...rule, serviceId: event.target.value })}>
          {services.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <select className={select} value={rule.payerId} onChange={(event) => onChange({ ...rule, payerId: event.target.value })}>
          {payers.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <select className={select} value={rule.methodId} onChange={(event) => onChange({ ...rule, methodId: event.target.value })}>
          {methods.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <select className={select} value={rule.accountId} onChange={(event) => onChange({ ...rule, accountId: event.target.value })}>
          {accounts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-2">
        <input
          className={select + " text-right tabular-nums"}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          onBlur={() => {
            const parsed = parseAmount(amount);
            if (parsed == null) {
              toast.error("Valor inválido.");
              setAmount(formatMoneyInput(rule.amount));
              return;
            }
            onChange({ ...rule, amount: parsed });
            setAmount(formatMoneyInput(parsed));
          }}
        />
      </td>
      <td className="px-3 py-2 text-right whitespace-nowrap">
        <button type="button" onClick={onLaunch} className="h-10 px-2 text-sm text-fg">
          Lançar {money(rule.amount)}
        </button>
        <button type="button" onClick={onRemove} className="h-10 px-2 text-sm text-muted">
          Excluir
        </button>
      </td>
    </tr>
  );
}
