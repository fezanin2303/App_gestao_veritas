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
      <Recipes />
    </Shell>
  );
}

function Recipes() {
  const services = useFinance((state) => state.services);
  const items = useFinance((state) => state.items);
  const recipes = useFinance((state) => state.recipes);
  const saveRecipe = useFinance((state) => state.saveRecipe);
  const removeRecipe = useFinance((state) => state.removeRecipe);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  return (
    <section className="mt-4 rounded-2xl border border-line bg-panel p-4">
      <h2 className="text-sm font-semibold text-fg">O que cada serviço tira do estoque</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">Quando a sessão entra no caixa, esses itens saem sozinhos. Labioplastia e consulta usam listas diferentes.</p>
      <ul className="mt-3 divide-y divide-line">
        {recipes.length === 0 ? <li className="py-2 text-sm text-muted">Nada ligado ainda.</li> : null}
        {recipes.map((recipe) => (
          <li key={recipe.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span>
              {services.find((item) => item.id === recipe.serviceId)?.name ?? "Serviço"} · {items.find((item) => item.id === recipe.itemId)?.name ?? "Item"} · {recipe.qty}
            </span>
            <button type="button" className="text-muted" onClick={() => removeRecipe(recipe.id)}>
              Tirar
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 grid gap-2 sm:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          const amount = parseAmount(qty);
          if (!serviceId || !itemId || amount == null || amount <= 0) {
            toast.error("Escolha o serviço, o item e a quantidade.");
            return;
          }
          saveRecipe({ id: newId("rec"), serviceId, itemId, qty: amount });
          setQty("1");
        }}
      >
        <select className="h-11 rounded-xl border border-line bg-white px-3 text-sm" value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
          <option value="">Serviço</option>
          {services.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select className="h-11 rounded-xl border border-line bg-white px-3 text-sm" value={itemId} onChange={(event) => setItemId(event.target.value)}>
          <option value="">Item do estoque</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <input className="h-11 rounded-xl border border-line bg-white px-3 text-sm" inputMode="decimal" value={qty} onChange={(event) => setQty(event.target.value)} />
        <button type="submit" className="h-11 rounded-xl bg-fg text-sm font-semibold text-white">
          Ligar
        </button>
      </form>
    </section>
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
