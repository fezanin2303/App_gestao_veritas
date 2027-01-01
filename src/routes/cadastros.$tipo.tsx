import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { UserAdmin } from "@/components/access";
import { formatMoneyInput, labelOf, money, newId, parseAmount, stockQty, type Named, type Rule } from "@/lib/finance/data";
import { useFinance, type EditorKind } from "@/lib/finance/store";

export const Route = createFileRoute("/cadastros/$tipo")({ component: Cadastro });

const FLOW = [
  { tipo: "contas", label: "Contas e caixas", hint: "Onde o dinheiro fica: caixa físico, conta corrente, poupança." },
  { tipo: "formas", label: "Formas de pagamento", hint: "Cada forma diz em qual conta cai, a taxa da máquina e em quantos dias recebe." },
  { tipo: "categorias", label: "Categorias", hint: "O grupo do lançamento. Consulta entra. Aluguel sai." },
  { tipo: "subcategorias", label: "Subcategorias", hint: "Ficam dentro de uma categoria. Não existem soltas." },
  { tipo: "servicos", label: "Serviços", hint: "O procedimento. Labioplastia é um serviço. O valor da Ana e o da Júlia mudam no orçamento." },
  { tipo: "planos", label: "Planos de saúde", hint: "O plano já guarda a conta, a forma e o prazo. Não repita isso em cada consulta." },
  { tipo: "precos", label: "Tabela de preços", hint: "Um valor para cada serviço em cada plano. Particular também é um plano." },
  { tipo: "centros", label: "Centros de custo", hint: "Separa, se quiser, o que é da clínica e o que é de outro núcleo." },
  { tipo: "fornecedores", label: "Fornecedores", hint: "Quem recebe o pagamento das contas." },
  { tipo: "socios", label: "Sócios", hint: "A cota entra no cálculo do lucro. A retirada é feita no caixa." },
  { tipo: "recorrentes", label: "Contas fixas", hint: "Aluguel e pró-labore. No mês, o caixa oferece o lançamento no dia marcado." },
  { tipo: "itens", label: "Itens de estoque", hint: "Medicamento, material e DIU. Lote e validade ficam no item." },
  { tipo: "consumo", label: "Consumo do serviço", hint: "O que sai do estoque quando aquele serviço entra no caixa." },
] as const;

function Cadastro() {
  const { tipo } = Route.useParams();
  const index = FLOW.findIndex((item) => item.tipo === tipo);
  const current = index >= 0 ? FLOW[index] : null;
  const next = index >= 0 ? FLOW[index + 1] : undefined;

  return (
    <Shell>
      {tipo === "usuarios" ? (
        <Frame title="Usuários" hint="Quem entra no programa. Só o admin cria nome e senha." step="" next={null}>
          <UserAdmin />
        </Frame>
      ) : !current ? (
        <p className="text-sm text-muted">Este cadastro não existe.</p>
      ) : (
        <Frame title={current.label} hint={current.hint} step={`${index + 1} de ${FLOW.length}`} next={next ?? null}>
          <Body tipo={tipo} />
        </Frame>
      )}
    </Shell>
  );
}

function Frame({ title, hint, step, next, children }: { title: string; hint: string; step: string; next: { tipo: string; label: string } | null; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          {step ? <p className="text-xs font-medium text-muted">Cadastro · passo {step}</p> : <p className="text-xs font-medium text-muted">Cadastro</p>}
          <h2 className="mt-1 text-lg font-semibold">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p>
        </div>
        {next ? (
          <Link to="/cadastros/$tipo" params={{ tipo: next.tipo }} className="h-10 rounded-xl border border-line bg-white px-3 text-sm leading-10">
            Próximo: {next.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function Body({ tipo }: { tipo: string }) {
  const openEditor = useFinance((state) => state.openEditor);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const methods = useFinance((state) => state.methods);
  const payers = useFinance((state) => state.payers);
  const centers = useFinance((state) => state.centers);
  const suppliers = useFinance((state) => state.suppliers);
  const subcategories = useFinance((state) => state.subcategories);
  const partners = useFinance((state) => state.partners);
  const bills = useFinance((state) => state.bills);
  const items = useFinance((state) => state.items);
  const stockMoves = useFinance((state) => state.stockMoves);
  const rules = useFinance((state) => state.rules);

  if (tipo === "contas") return <Grid title="Contas" onNew={() => openEditor({ kind: "account", id: null })} heads={["Conta", "Detalhe", "Saldo inicial"]} rows={accounts.map((item) => ({ id: item.id, kind: "account" as EditorKind, cells: [item.name, item.detail || "—", money(item.opening)] }))} />;
  if (tipo === "categorias") return <Grid title="Categorias" onNew={() => openEditor({ kind: "category", id: null })} heads={["Grupo", "Nome", "Direção"]} rows={categories.map((item) => ({ id: item.id, kind: "category" as EditorKind, cells: [item.group || "—", item.name, item.direction === "in" ? "Entrada" : "Saída"] }))} />;
  if (tipo === "subcategorias") return <Grid title="Subcategorias" onNew={() => openEditor({ kind: "subcategory", id: null })} heads={["Categoria", "Subcategoria"]} rows={subcategories.map((item) => ({ id: item.id, kind: "subcategory" as EditorKind, cells: [labelOf(categories, item.categoryId), item.name] }))} />;
  if (tipo === "formas") {
    return (
      <Grid
        title="Formas"
        onNew={() => openEditor({ kind: "method", id: null })}
        heads={["Forma", "Conta", "Máquina", "Conciliação", "Prazo", "Antecipa"]}
        rows={methods.map((item) => ({ id: item.id, kind: "method" as EditorKind, cells: [item.name, labelOf(accounts, item.accountId), `${item.machineRate}%`, `${item.reconcileRate}%`, `${item.receiveDays} dias`, item.anticipation ? `${item.anticipationRate}%` : "Não"] }))}
      />
    );
  }
  if (tipo === "planos") {
    return (
      <Grid
        title="Planos"
        onNew={() => openEditor({ kind: "payer", id: null })}
        heads={["Plano", "Conta", "Forma", "Prazo", "Preços"]}
        rows={payers.map((item) => ({ id: item.id, kind: "payer" as EditorKind, cells: [item.name, labelOf(accounts, item.accountId), labelOf(methods, item.methodId), `${item.receiveDays} dias`, String(rules.filter((rule) => rule.payerId === item.id).length)] }))}
      />
    );
  }
  if (tipo === "servicos") return <Services />;
  if (tipo === "precos") return <Prices />;
  if (tipo === "centros") return <Grid title="Centros" onNew={() => openEditor({ kind: "center", id: null })} heads={["Centro"]} rows={centers.map((item) => ({ id: item.id, kind: "center" as EditorKind, cells: [item.name] }))} />;
  if (tipo === "fornecedores") return <Grid title="Fornecedores" onNew={() => openEditor({ kind: "supplier", id: null })} heads={["Fornecedor"]} rows={suppliers.map((item) => ({ id: item.id, kind: "supplier" as EditorKind, cells: [item.name] }))} />;
  if (tipo === "socios") return <Grid title="Sócios" onNew={() => openEditor({ kind: "partner", id: null })} heads={["Nome", "Cota"]} rows={partners.map((item) => ({ id: item.id, kind: "partner" as EditorKind, cells: [item.name, `${item.share}%`] }))} />;
  if (tipo === "recorrentes") return <Grid title="Contas fixas" onNew={() => openEditor({ kind: "bill", id: null })} heads={["Dia", "Descrição", "Valor"]} rows={bills.map((item) => ({ id: item.id, kind: "bill" as EditorKind, cells: [String(item.day), item.description, money(item.amount)] }))} />;
  if (tipo === "itens") return <Grid title="Itens" onNew={() => openEditor({ kind: "item", id: null })} heads={["Item", "Grupo", "Lote", "Validade", "Em estoque"]} rows={items.map((item) => ({ id: item.id, kind: "item" as EditorKind, cells: [item.name, item.group || "—", item.lot || "—", item.expires || "—", String(stockQty(item.id, stockMoves))] }))} />;
  if (tipo === "consumo") return <Consumption />;
  return null;
}

function Grid({ title, heads, rows, onNew }: { title: string; heads: string[]; rows: Array<{ id: string; kind: EditorKind; cells: string[] }>; onNew: () => void }) {
  const openEditor = useFinance((state) => state.openEditor);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <button type="button" onClick={onNew} className="h-9 rounded-xl bg-mint px-3 text-sm font-semibold text-white">
          Novo
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-[#fafafa] text-left text-xs text-muted">
            <tr>
              {heads.map((head) => (
                <th key={head} className="px-4 py-2 font-medium">
                  {head}
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={heads.length + 1} className="px-4 py-8 text-muted">
                  Nada nesta lista. Use Novo.
                </td>
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-line">
                {row.cells.map((cell, index) => (
                  <td key={`${row.id}-${index}`} className="px-4 py-2.5">
                    {cell}
                  </td>
                ))}
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => openEditor({ kind: row.kind, id: row.id })} className="text-sm underline-offset-2 hover:underline">
                    Abrir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Services() {
  const services = useFinance((state) => state.services);
  const saveNamed = useFinance((state) => state.saveNamed);
  const removeNamed = useFinance((state) => state.removeNamed);
  const [name, setName] = useState("");
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <form
        className="flex gap-2 border-b border-line p-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          saveNamed("services", { id: newId("srv"), name: name.trim() });
          setName("");
        }}
      >
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome do serviço" className="h-10 flex-1 rounded-xl border border-line px-3 text-sm" />
        <button type="submit" className="h-10 rounded-xl bg-mint px-3 text-sm font-semibold text-white">
          Criar
        </button>
      </form>
      <ul>
        {services.length === 0 ? <li className="px-4 py-8 text-sm text-muted">Nenhum serviço.</li> : null}
        {services.map((item) => (
          <li key={item.id} className="flex items-center gap-2 border-t border-line px-3 py-2">
            <input
              className="h-10 flex-1 rounded-xl border border-line px-3 text-sm"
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
    </div>
  );
}

function Prices() {
  const services = useFinance((state) => state.services);
  const payers = useFinance((state) => state.payers);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const rules = useFinance((state) => state.rules);
  const saveRule = useFinance((state) => state.saveRule);
  const removeRule = useFinance((state) => state.removeRule);
  const openLaunch = useFinance((state) => state.openLaunch);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h3 className="text-sm font-semibold">Preço por serviço e plano</h3>
        <button
          type="button"
          onClick={() => saveRule({ id: newId("reg"), serviceId: services[0]?.id ?? "", payerId: payers[0]?.id ?? "", methodId: methods[0]?.id ?? "", accountId: accounts[0]?.id ?? "", amount: 0 })}
          className="h-9 rounded-xl bg-mint px-3 text-sm font-semibold text-white"
        >
          Nova linha
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-[#fafafa] text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Serviço</th>
              <th className="px-3 py-2 font-medium">Plano</th>
              <th className="px-3 py-2 font-medium">Forma</th>
              <th className="px-3 py-2 font-medium">Conta</th>
              <th className="px-3 py-2 text-right font-medium">Valor</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rules.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-muted">
                  Nenhuma linha. Exemplo: consulta, Unimed, 180,00.
                </td>
              </tr>
            ) : null}
            {rules.map((rule) => (
              <RuleRow key={rule.id} rule={rule} services={services} payers={payers} methods={methods} accounts={accounts} onChange={saveRule} onRemove={() => removeRule(rule.id)} onLaunch={() => openLaunch({ preset: { mode: "in", at: new Date().toISOString().slice(0, 10), time: "08:00", amount: formatMoneyInput(rule.amount), categoryId: "", methodId: rule.methodId, accountId: rule.accountId, centerId: "", description: `${services.find((item) => item.id === rule.serviceId)?.name ?? "Serviço"} · ${payers.find((item) => item.id === rule.payerId)?.name ?? "Plano"}`, party: "", serviceId: rule.serviceId, payerId: rule.payerId, partnerId: "", counterAccountId: "", subcategoryId: "", supplierId: "", receiptName: "", nf: rule.methodId === "dinheiro" ? "pendente" : "emitida", billId: "" } })} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Consumption() {
  const services = useFinance((state) => state.services);
  const items = useFinance((state) => state.items);
  const recipes = useFinance((state) => state.recipes);
  const saveRecipe = useFinance((state) => state.saveRecipe);
  const removeRecipe = useFinance((state) => state.removeRecipe);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [itemId, setItemId] = useState(items[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <form
        className="grid gap-2 border-b border-line p-3 sm:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          const amount = parseAmount(qty);
          if (!serviceId || !itemId || amount == null) {
            toast.error("Escolha o serviço, o item e a quantidade.");
            return;
          }
          saveRecipe({ id: newId("rec"), serviceId, itemId, qty: amount });
        }}
      >
        <select className="h-10 rounded-xl border border-line px-2 text-sm" value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
          <option value="">Serviço</option>
          {services.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        <select className="h-10 rounded-xl border border-line px-2 text-sm" value={itemId} onChange={(event) => setItemId(event.target.value)}>
          <option value="">Item</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        <input className="h-10 rounded-xl border border-line px-3 text-sm" inputMode="decimal" value={qty} onChange={(event) => setQty(event.target.value)} />
        <button type="submit" className="h-10 rounded-xl bg-mint text-sm font-semibold text-white">Ligar</button>
      </form>
      <ul>
        {recipes.length === 0 ? <li className="px-4 py-8 text-sm text-muted">Nenhum serviço consome estoque ainda.</li> : null}
        {recipes.map((recipe) => (
          <li key={recipe.id} className="flex items-center justify-between border-t border-line px-4 py-2.5 text-sm">
            <span>{services.find((item) => item.id === recipe.serviceId)?.name ?? "Serviço"} · {items.find((item) => item.id === recipe.itemId)?.name ?? "Item"} · {recipe.qty}</span>
            <button type="button" className="text-muted" onClick={() => removeRecipe(recipe.id)}>Tirar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RuleRow({ rule, services, payers, methods, accounts, onChange, onRemove, onLaunch }: { rule: Rule; services: Named[]; payers: Named[]; methods: Named[]; accounts: Array<{ id: string; name: string }>; onChange: (rule: Rule) => void; onRemove: () => void; onLaunch: () => void }) {
  const [amount, setAmount] = useState(formatMoneyInput(rule.amount));
  const select = "h-10 w-full rounded-xl border border-line bg-white px-2 text-sm";
  return (
    <tr className="border-t border-line">
      <td className="px-3 py-2">
        <select className={select} value={rule.serviceId} onChange={(event) => onChange({ ...rule, serviceId: event.target.value })}>
          {services.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </td>
      <td className="px-3 py-2">
        <select className={select} value={rule.payerId} onChange={(event) => onChange({ ...rule, payerId: event.target.value })}>
          {payers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </td>
      <td className="px-3 py-2">
        <select className={select} value={rule.methodId} onChange={(event) => onChange({ ...rule, methodId: event.target.value })}>
          {methods.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </td>
      <td className="px-3 py-2">
        <select className={select} value={rule.accountId} onChange={(event) => onChange({ ...rule, accountId: event.target.value })}>
          {accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </td>
      <td className="px-3 py-2">
        <input
          className={select + " text-right tabular-nums"}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          onBlur={() => {
            const parsed = parseAmount(amount);
            if (parsed == null) return;
            onChange({ ...rule, amount: parsed });
            setAmount(formatMoneyInput(parsed));
          }}
        />
      </td>
      <td className="px-3 py-2 text-right whitespace-nowrap">
        <button type="button" onClick={onLaunch} className="h-10 px-2 text-sm">Lançar</button>
        <button type="button" onClick={onRemove} className="h-10 px-2 text-sm text-muted">Excluir</button>
      </td>
    </tr>
  );
}
