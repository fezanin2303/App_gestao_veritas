import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Field, Select, fieldClass } from "@/components/launch";
import { blankMethod, blankPayer, formatMoneyInput, newId, parseAmount, parseSigned, type Account, type Bill, type Category, type Direction, type Method, type Named, type Partner, type Payer, type Rule, type StockItem } from "@/lib/finance/data";
import { useFinance, type EditorKind } from "@/lib/finance/store";

const TITLES: Record<EditorKind, [string, string]> = {
  account: ["Nova conta", "Editar conta"],
  category: ["Nova categoria", "Editar categoria"],
  service: ["Novo serviço", "Editar serviço"],
  payer: ["Novo convênio", "Editar convênio"],
  method: ["Nova forma", "Editar forma"],
  center: ["Novo centro", "Editar centro"],
  supplier: ["Novo fornecedor", "Editar fornecedor"],
  subcategory: ["Nova subcategoria", "Editar subcategoria"],
  rule: ["Nova regra", "Editar regra"],
  bill: ["Nova conta recorrente", "Editar conta recorrente"],
  partner: ["Novo sócio", "Editar sócio"],
  item: ["Novo item", "Editar item"],
};

export function RecordEditor() {
  const editor = useFinance((state) => state.editor);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!editor) return;
    setArmed(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeEditor();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [editor, closeEditor]);

  if (!editor) return null;
  const [createTitle, editTitle] = TITLES[editor.kind];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Fechar edição" onClick={closeEditor} />
      <div className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-panel">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-xs text-muted">Cadastro</p>
            <h2 className="text-2xl text-fg">{editor.id ? editTitle : createTitle}</h2>
          </div>
          <button type="button" onClick={closeEditor} className="h-11 px-3 text-sm text-muted">
            Fechar
          </button>
        </header>
        <EditorBody key={`${editor.kind}-${editor.id ?? "novo"}`} kind={editor.kind} id={editor.id} armed={armed} arm={() => setArmed(true)} />
      </div>
    </div>
  );
}

function EditorBody({ kind, id, armed, arm }: { kind: EditorKind; id: string | null; armed: boolean; arm: () => void }) {
  if (kind === "account") return <AccountForm id={id} armed={armed} arm={arm} />;
  if (kind === "category") return <CategoryForm id={id} armed={armed} arm={arm} />;
  if (kind === "rule") return <RuleForm id={id} armed={armed} arm={arm} />;
  if (kind === "bill") return <BillForm id={id} armed={armed} arm={arm} />;
  if (kind === "partner") return <PartnerForm id={id} armed={armed} arm={arm} />;
  if (kind === "item") return <ItemForm id={id} armed={armed} arm={arm} />;
  if (kind === "method") return <MethodForm id={id} armed={armed} arm={arm} />;
  if (kind === "payer") return <PayerForm id={id} armed={armed} arm={arm} />;
  if (kind === "subcategory") return <SubcategoryForm id={id} armed={armed} arm={arm} />;
  return <NamedForm bucket={kind} id={id} armed={armed} arm={arm} />;
}

function Form({
  children,
  onSave,
  canDelete,
  armed,
  onDelete,
  arm,
}: {
  children: React.ReactNode;
  onSave: () => void;
  canDelete: boolean;
  armed: boolean;
  onDelete: () => void;
  arm: () => void;
}) {
  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">{children}</div>
      <footer className="flex gap-2 border-t border-line p-4">
        {canDelete ? (
          <button
            type="button"
            onClick={() => {
              if (!armed) {
                arm();
                return;
              }
              onDelete();
            }}
            className="h-11 rounded-xl border border-line px-3 text-sm text-clay"
          >
            {armed ? "Confirmar" : "Excluir"}
          </button>
        ) : null}
        <button type="submit" className="h-11 flex-1 rounded-xl bg-mint text-sm font-semibold text-mint-ink">
          Salvar
        </button>
      </footer>
    </form>
  );
}

function failOrClose(message: string | null, close: () => void) {
  if (message) {
    toast.error(message);
    return;
  }
  toast.success("Excluído.");
  close();
}

function AccountForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const current = useFinance((state) => state.accounts.find((item) => item.id === id));
  const saveAccount = useFinance((state) => state.saveAccount);
  const removeAccount = useFinance((state) => state.removeAccount);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [detail, setDetail] = useState(current?.detail ?? "");
  const [opening, setOpening] = useState(current ? formatMoneyInput(current.opening) : "0,00");
  return (
    <Form
      onSave={() => {
        const value = parseSigned(opening);
        if (!name.trim() || value == null) {
          toast.error("Informe nome e saldo inicial.");
          return;
        }
        const account: Account = { id: current?.id ?? newId("conta"), name: name.trim(), detail: detail.trim() || "Conta", opening: value };
        saveAccount(account);
        toast.success("Conta salva.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removeAccount(current?.id ?? ""), closeEditor)}
    >
      <Field label="Nome">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
      <Field label="Detalhe">
        <input className={fieldClass} value={detail} onChange={(event) => setDetail(event.target.value)} />
      </Field>
      <Field label="Saldo inicial">
        <input className={fieldClass} value={opening} onChange={(event) => setOpening(event.target.value)} />
      </Field>
    </Form>
  );
}

function CategoryForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const categories = useFinance((state) => state.categories);
  const current = categories.find((item) => item.id === id);
  const saveCategory = useFinance((state) => state.saveCategory);
  const removeCategory = useFinance((state) => state.removeCategory);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [group, setGroup] = useState(current?.group ?? "Despesas");
  const [direction, setDirection] = useState<Direction>(current?.direction ?? "out");
  const groups = [...new Set(categories.map((item) => item.group))];
  return (
    <Form
      onSave={() => {
        if (!name.trim() || !group.trim()) {
          toast.error("Informe nome e grupo.");
          return;
        }
        const category: Category = { id: current?.id ?? newId("cat"), name: name.trim(), group: group.trim(), direction };
        saveCategory(category);
        toast.success("Categoria salva.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removeCategory(current?.id ?? ""), closeEditor)}
    >
      <Field label="Nome">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
      <Field label="Grupo">
        <input className={fieldClass} list="grupos-categoria" value={group} onChange={(event) => setGroup(event.target.value)} />
        <datalist id="grupos-categoria">
          {groups.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {(["in", "out"] as Direction[]).map((item) => (
          <button key={item} type="button" onClick={() => setDirection(item)} className={"h-11 rounded-xl text-sm font-semibold " + (direction === item ? (item === "in" ? "bg-fg text-white" : "bg-mint text-white") : "border border-line text-fg")}>
            {item === "in" ? "Entrada" : "Saída"}
          </button>
        ))}
      </div>
    </Form>
  );
}

function rateOf(raw: string): number | null {
  if (!raw.trim()) return 0;
  const value = parseSigned(raw);
  if (value == null || value < 0) return null;
  return value;
}

function MethodForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const current = methods.find((item) => item.id === id);
  const saveMethod = useFinance((state) => state.saveMethod);
  const removeMethod = useFinance((state) => state.removeMethod);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [accountId, setAccountId] = useState(current?.accountId ?? accounts[0]?.id ?? "");
  const [machine, setMachine] = useState(current ? String(current.machineRate).replace(".", ",") : "0");
  const [reconcile, setReconcile] = useState(current ? String(current.reconcileRate).replace(".", ",") : "0");
  const [days, setDays] = useState(String(current?.receiveDays ?? 0));
  const [anticipation, setAnticipation] = useState(current?.anticipation ?? false);
  const [anticipationRate, setAnticipationRate] = useState(current ? String(current.anticipationRate).replace(".", ",") : "0");
  return (
    <Form
      onSave={() => {
        if (!name.trim()) {
          toast.error("Informe o nome da forma.");
          return;
        }
        const machineRate = rateOf(machine);
        const reconcileRate = rateOf(reconcile);
        const fee = rateOf(anticipationRate);
        const receiveDays = Number(days);
        if (machineRate == null || reconcileRate == null || fee == null || !Number.isInteger(receiveDays) || receiveDays < 0) {
          toast.error("Taxas e prazo precisam ser números válidos.");
          return;
        }
        const method: Method = blankMethod({
          id: current?.id ?? newId("forma"),
          name: name.trim(),
          accountId,
          machineRate,
          reconcileRate,
          receiveDays,
          anticipation,
          anticipationRate: fee,
        });
        saveMethod(method);
        toast.success("Forma salva.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removeMethod(current?.id ?? ""), closeEditor)}
    >
      <Field label="Nome">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="Débito" required />
      </Field>
      <Field label="Conta que recebe">
        <Select value={accountId} onChange={setAccountId} options={accounts} />
      </Field>
      <Field label="Taxa da máquina (%)">
        <input className={fieldClass} inputMode="decimal" value={machine} onChange={(event) => setMachine(event.target.value)} />
      </Field>
      <Field label="Taxa de conciliação (%)">
        <input className={fieldClass} inputMode="decimal" value={reconcile} onChange={(event) => setReconcile(event.target.value)} />
      </Field>
      <Field label="Prazo para cair na conta (dias)">
        <input className={fieldClass} inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-fg">
        <input type="checkbox" checked={anticipation} onChange={(event) => setAnticipation(event.target.checked)} />
        Antecipa o recebível
      </label>
      {anticipation ? (
        <Field label="Taxa de antecipação (%)">
          <input className={fieldClass} inputMode="decimal" value={anticipationRate} onChange={(event) => setAnticipationRate(event.target.value)} />
        </Field>
      ) : null}
    </Form>
  );
}

function PayerForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const payers = useFinance((state) => state.payers);
  const services = useFinance((state) => state.services);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const rules = useFinance((state) => state.rules);
  const current = payers.find((item) => item.id === id);
  const savePlan = useFinance((state) => state.savePlan);
  const removePayer = useFinance((state) => state.removePayer);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [accountId, setAccountId] = useState(current?.accountId ?? accounts[0]?.id ?? "");
  const [methodId, setMethodId] = useState(current?.methodId ?? methods[0]?.id ?? "");
  const [days, setDays] = useState(String(current?.receiveDays ?? 0));
  const [prices, setPrices] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const service of services) {
      const found = rules.find((item) => item.payerId === current?.id && item.serviceId === service.id);
      initial[service.id] = found ? formatMoneyInput(found.amount) : "";
    }
    return initial;
  });
  return (
    <Form
      onSave={() => {
        if (!name.trim()) {
          toast.error("Informe o nome do plano.");
          return;
        }
        const receiveDays = Number(days);
        if (!Number.isInteger(receiveDays) || receiveDays < 0) {
          toast.error("Informe o prazo em dias.");
          return;
        }
        const payer: Payer = blankPayer({ id: current?.id ?? newId("conv"), name: name.trim(), accountId, methodId, receiveDays });
        const parsed: Array<{ serviceId: string; amount: number }> = [];
        for (const service of services) {
          const raw = prices[service.id]?.trim() ?? "";
          if (!raw) continue;
          const amount = parseAmount(raw);
          if (amount == null) {
            toast.error(`Valor inválido em ${service.name}.`);
            return;
          }
          parsed.push({ serviceId: service.id, amount });
        }
        savePlan(payer, parsed);
        toast.success("Plano salvo. Conta, forma e preços valem para todos os serviços.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removePayer(current?.id ?? ""), closeEditor)}
    >
      <Field label="Plano">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="Unimed" required />
      </Field>
      <Field label="Conta que recebe">
        <Select value={accountId} onChange={setAccountId} options={accounts} />
      </Field>
      <Field label="Forma de pagamento">
        <Select value={methodId} onChange={setMethodId} options={methods} />
      </Field>
      <Field label="Prazo de recebimento (dias)">
        <input className={fieldClass} inputMode="numeric" value={days} onChange={(event) => setDays(event.target.value)} />
      </Field>
      <div>
        <p className="mb-2 text-xs text-muted">Preço de cada serviço neste plano. Conta e forma não se repetem.</p>
        <div className="space-y-2">
          {services.length === 0 ? <p className="text-sm text-muted">Cadastre os serviços antes dos preços.</p> : null}
          {services.map((service) => (
            <label key={service.id} className="grid grid-cols-[1fr_8rem] items-center gap-2 text-sm">
              <span className="text-fg">{service.name}</span>
              <input
                className={fieldClass}
                inputMode="decimal"
                placeholder="0,00"
                value={prices[service.id] ?? ""}
                onChange={(event) => setPrices((currentPrices) => ({ ...currentPrices, [service.id]: event.target.value }))}
              />
            </label>
          ))}
        </div>
      </div>
    </Form>
  );
}

function NamedForm({ bucket, id, armed, arm }: { bucket: "service" | "center" | "supplier"; id: string | null; armed: boolean; arm: () => void }) {
  const key = bucket === "service" ? "services" : bucket === "supplier" ? "suppliers" : "centers";
  const current = useFinance((state) => state[key].find((item) => item.id === id));
  const saveNamed = useFinance((state) => state.saveNamed);
  const removeNamed = useFinance((state) => state.removeNamed);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  return (
    <Form
      onSave={() => {
        if (!name.trim()) {
          toast.error("Informe o nome.");
          return;
        }
        const item: Named = { id: current?.id ?? newId(bucket), name: name.trim() };
        saveNamed(key, item);
        toast.success("Salvo.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removeNamed(key, current?.id ?? ""), closeEditor)}
    >
      <Field label="Nome">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
    </Form>
  );
}

function SubcategoryForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const current = useFinance((state) => state.subcategories.find((item) => item.id === id));
  const categories = useFinance((state) => state.categories);
  const saveSubcategory = useFinance((state) => state.saveSubcategory);
  const removeSubcategory = useFinance((state) => state.removeSubcategory);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [categoryId, setCategoryId] = useState(current?.categoryId ?? categories[0]?.id ?? "");
  return (
    <Form
      onSave={() => {
        if (!name.trim() || !categoryId) {
          toast.error("Informe a categoria e o nome.");
          return;
        }
        saveSubcategory({ id: current?.id ?? newId("sub"), name: name.trim(), categoryId });
        toast.success("Salvo.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removeSubcategory(current?.id ?? ""), closeEditor)}
    >
      <Field label="Categoria">
        <Select value={categoryId} onChange={setCategoryId} options={categories} />
      </Field>
      <Field label="Subcategoria">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
    </Form>
  );
}

function RuleForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const rules = useFinance((state) => state.rules);
  const services = useFinance((state) => state.services);
  const payers = useFinance((state) => state.payers);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const current = rules.find((item) => item.id === id);
  const saveRule = useFinance((state) => state.saveRule);
  const removeRule = useFinance((state) => state.removeRule);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [serviceId, setServiceId] = useState(current?.serviceId ?? services[0]?.id ?? "");
  const [payerId, setPayerId] = useState(current?.payerId ?? payers[0]?.id ?? "");
  const [methodId, setMethodId] = useState(current?.methodId ?? methods[0]?.id ?? "");
  const [accountId, setAccountId] = useState(current?.accountId ?? accounts[0]?.id ?? "");
  const [amount, setAmount] = useState(current ? formatMoneyInput(current.amount) : "");
  return (
    <Form
      onSave={() => {
        const parsed = parseAmount(amount);
        if (parsed == null) {
          toast.error("Informe o valor.");
          return;
        }
        const rule: Rule = { id: current?.id ?? newId("regra"), serviceId, payerId, methodId, accountId, amount: parsed };
        saveRule(rule);
        toast.success("Regra salva.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => {
        if (current) removeRule(current.id);
        toast.success("Regra excluída.");
        closeEditor();
      }}
    >
      <Field label="Serviço">
        <Select value={serviceId} onChange={setServiceId} options={services} />
      </Field>
      <Field label="Convênio">
        <Select value={payerId} onChange={setPayerId} options={payers} />
      </Field>
      <Field label="Forma">
        <Select value={methodId} onChange={setMethodId} options={methods} />
      </Field>
      <Field label="Conta">
        <Select value={accountId} onChange={setAccountId} options={accounts} />
      </Field>
      <Field label="Valor">
        <input className={fieldClass} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
    </Form>
  );
}

function BillForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const bills = useFinance((state) => state.bills);
  const categories = useFinance((state) => state.categories);
  const methods = useFinance((state) => state.methods);
  const accounts = useFinance((state) => state.accounts);
  const centers = useFinance((state) => state.centers);
  const current = bills.find((item) => item.id === id);
  const saveBill = useFinance((state) => state.saveBill);
  const removeBill = useFinance((state) => state.removeBill);
  const closeEditor = useFinance((state) => state.closeEditor);
  const outs = categories.filter((item) => item.direction === "out" && item.id !== "distribuicao");
  const [description, setDescription] = useState(current?.description ?? "");
  const [party, setParty] = useState(current?.party ?? "");
  const [day, setDay] = useState(String(current?.day ?? 5));
  const [amount, setAmount] = useState(current ? formatMoneyInput(current.amount) : "");
  const [categoryId, setCategoryId] = useState(current?.categoryId ?? outs[0]?.id ?? "");
  const [methodId, setMethodId] = useState(current?.methodId ?? methods[0]?.id ?? "");
  const [accountId, setAccountId] = useState(current?.accountId ?? accounts[0]?.id ?? "");
  const [centerId, setCenterId] = useState(current?.centerId ?? centers[0]?.id ?? "");
  const [vary, setVary] = useState(current?.vary ?? false);
  return (
    <Form
      onSave={() => {
        const parsed = parseAmount(amount);
        const dayNumber = Number(day);
        if (!description.trim() || parsed == null || !Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 31) {
          toast.error("Revise descrição, valor e dia (1 a 31).");
          return;
        }
        const bill: Bill = { id: current?.id ?? newId("conta-mes"), day: dayNumber, amount: parsed, categoryId, methodId, accountId, centerId, description: description.trim(), party: party.trim(), vary };
        saveBill(bill);
        toast.success("Conta recorrente salva.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => {
        if (current) removeBill(current.id);
        toast.success("Conta recorrente excluída.");
        closeEditor();
      }}
    >
      <Field label="Descrição">
        <input className={fieldClass} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <Field label="Favorecido">
        <input className={fieldClass} value={party} onChange={(event) => setParty(event.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Dia">
          <input className={fieldClass} value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        <Field label="Valor">
          <input className={fieldClass} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      </div>
      <Field label="Categoria">
        <Select value={categoryId} onChange={setCategoryId} options={outs} />
      </Field>
      <Field label="Forma">
        <Select value={methodId} onChange={setMethodId} options={methods} />
      </Field>
      <Field label="Conta">
        <Select value={accountId} onChange={setAccountId} options={accounts} />
      </Field>
      <Field label="Centro">
        <Select value={centerId} onChange={setCenterId} options={centers} />
      </Field>
      <label className="flex h-11 items-center gap-3 text-sm text-muted">
        <input type="checkbox" checked={vary} onChange={(event) => setVary(event.target.checked)} />
        Valor varia um pouco por mês
      </label>
    </Form>
  );
}

function PartnerForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const current = useFinance((state) => state.partners.find((item) => item.id === id));
  const savePartner = useFinance((state) => state.savePartner);
  const removePartner = useFinance((state) => state.removePartner);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [share, setShare] = useState(String(current?.share ?? 0));
  return (
    <Form
      onSave={() => {
        const value = Number(share.replace(",", "."));
        if (!name.trim() || !Number.isFinite(value) || value < 0 || value > 100) {
          toast.error("Informe o nome e a cota entre 0 e 100.");
          return;
        }
        const partner: Partner = { id: current?.id ?? newId("socio"), name: name.trim(), share: Math.round(value * 100) / 100 };
        savePartner(partner);
        toast.success("Sócio salvo.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removePartner(current?.id ?? ""), closeEditor)}
    >
      <Field label="Nome">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
      <Field label="Cota de lucros (%)">
        <input className={fieldClass} inputMode="decimal" value={share} onChange={(event) => setShare(event.target.value)} />
      </Field>
    </Form>
  );
}

function ItemForm({ id, armed, arm }: { id: string | null; armed: boolean; arm: () => void }) {
  const items = useFinance((state) => state.items);
  const current = items.find((item) => item.id === id);
  const saveItem = useFinance((state) => state.saveItem);
  const removeItem = useFinance((state) => state.removeItem);
  const closeEditor = useFinance((state) => state.closeEditor);
  const [name, setName] = useState(current?.name ?? "");
  const [group, setGroup] = useState(current?.group ?? "Medicamento");
  const [unit, setUnit] = useState(current?.unit ?? "un");
  const [minQty, setMinQty] = useState(String(current?.minQty ?? 1));
  const [cost, setCost] = useState(current ? formatMoneyInput(current.cost) : "");
  const [lot, setLot] = useState(current?.lot ?? "");
  const [expires, setExpires] = useState(current?.expires ?? "");
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <Form
      onSave={() => {
        const min = Number(minQty.replace(",", "."));
        const parsed = parseAmount(cost) ?? 0;
        if (!name.trim() || !group.trim() || !unit.trim() || !Number.isFinite(min) || min < 0) {
          toast.error("Revise nome, grupo, unidade e mínimo.");
          return;
        }
        const item: StockItem = { id: current?.id ?? newId("item"), name: name.trim(), group: group.trim(), unit: unit.trim(), minQty: min, cost: parsed, lot: lot.trim(), expires };
        saveItem(item);
        toast.success("Item salvo.");
        closeEditor();
      }}
      canDelete={Boolean(current)}
      armed={armed}
      arm={arm}
      onDelete={() => failOrClose(removeItem(current?.id ?? ""), closeEditor)}
    >
      <Field label="Nome">
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
      <Field label="Grupo">
        <input className={fieldClass} list="grupos-estoque" value={group} onChange={(event) => setGroup(event.target.value)} />
        <datalist id="grupos-estoque">
          {["Medicamento", "Aplicação", "DIU", "Material", ...groups].filter((value, index, all) => all.indexOf(value) === index).map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Unidade">
          <input className={fieldClass} value={unit} onChange={(event) => setUnit(event.target.value)} />
        </Field>
        <Field label="Mínimo">
          <input className={fieldClass} value={minQty} onChange={(event) => setMinQty(event.target.value)} />
        </Field>
      </div>
      <Field label="Custo unitário">
        <input className={fieldClass} value={cost} onChange={(event) => setCost(event.target.value)} />
      </Field>
      <Field label="Lote">
        <input className={fieldClass} value={lot} onChange={(event) => setLot(event.target.value)} />
      </Field>
      <Field label="Validade">
        <input className={fieldClass} type="date" value={expires} onChange={(event) => setExpires(event.target.value)} />
      </Field>
    </Form>
  );
}
