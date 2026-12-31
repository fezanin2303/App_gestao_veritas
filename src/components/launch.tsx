import { useEffect, useState } from "react";
import { toast } from "sonner";
import { TODAY, accountBalance, categoryForService, formatMoneyInput, labelOf, methodFee, methodNet, money, parseAmount, settlementOf, type Movement, type NfStatus } from "@/lib/finance/data";
import { useFinance, type LaunchMode, type LaunchPreset } from "@/lib/finance/store";

type Draft = LaunchPreset;
const field = "h-11 w-full rounded-xl border border-line bg-ink px-3 text-sm text-fg outline-none";

function emptyDraft(categoryId: string, accountId: string, methodId: string): Draft {
  return {
    mode: "in",
    at: TODAY,
    time: "08:00",
    amount: "",
    categoryId,
    methodId,
    accountId,
    centerId: "clinica",
    description: "",
    party: "",
    serviceId: "consulta",
    payerId: "unimed",
    partnerId: "",
    counterAccountId: "",
    subcategoryId: "",
    supplierId: "",
    receiptName: "",
    nf: "emitida",
    billId: "",
    patientId: "",
    budgetId: "",
    nfNumber: "",
    billed: "",
  };
}

function modeOf(item: Movement): LaunchMode {
  if (item.nature === "retirada") return "retirada";
  return item.direction;
}

function fromMovement(item: Movement): Draft {
  return {
    mode: modeOf(item),
    at: item.at,
    time: item.time,
    amount: formatMoneyInput(item.amount),
    categoryId: item.categoryId,
    methodId: item.methodId,
    accountId: item.accountId,
    centerId: item.centerId,
    description: item.description,
    party: item.party,
    serviceId: item.serviceId,
    payerId: item.payerId,
    partnerId: item.partnerId,
    counterAccountId: item.counterAccountId,
    subcategoryId: item.subcategoryId,
    supplierId: item.supplierId,
    receiptName: item.receiptName,
    nf: item.nf,
    billId: item.billId,
    patientId: item.patientId,
    budgetId: item.budgetId,
    nfNumber: item.nfNumber,
    billed: formatMoneyInput(item.billed || item.amount),
    sessionId: item.sessionId,
  };
}

export function LaunchDialog() {
  const composer = useFinance((state) => state.composer);
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const services = useFinance((state) => state.services);
  const payers = useFinance((state) => state.payers);
  const methods = useFinance((state) => state.methods);
  const centers = useFinance((state) => state.centers);
  const suppliers = useFinance((state) => state.suppliers);
  const subcategories = useFinance((state) => state.subcategories);
  const receipts = useFinance((state) => state.receipts);
  const partners = useFinance((state) => state.partners);
  const patients = useFinance((state) => state.patients);
  const rules = useFinance((state) => state.rules);
  const closeLaunch = useFinance((state) => state.closeLaunch);
  const saveMovement = useFinance((state) => state.saveMovement);
  const saveReceipt = useFinance((state) => state.saveReceipt);
  const removeMovement = useFinance((state) => state.removeMovement);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft("consultas", "bb", "pix"));
  const [file, setFile] = useState<File | null>(null);
  const [keep, setKeep] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!composer.open) return;
    setArmed(false);
    setFile(null);
    const state = useFinance.getState();
    const base = emptyDraft(
      state.categories.find((item) => item.direction === "in")?.id ?? "",
      state.accounts[0]?.id ?? "",
      state.methods.find((item) => item.id === "pix")?.id ?? state.methods[0]?.id ?? "",
    );
    base.partnerId = state.partners[0]?.id ?? "";
    base.counterAccountId = state.accounts.find((item) => item.id !== base.accountId)?.id ?? "";
    if (composer.editId) {
      const found = state.movements.find((item) => item.id === composer.editId);
      setDraft(found ? fromMovement(found) : base);
      return;
    }
    const seeded = composer.preset ? { ...base, ...composer.preset } : { ...base, serviceId: state.services[0]?.id ?? "", payerId: state.payers[0]?.id ?? "" };
    setDraft(seeded.mode === "in" ? applyRule(seeded, state, true) : seeded);
  }, [composer.open, composer.editId, composer.preset]);

  useEffect(() => {
    if (!composer.open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLaunch();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [composer.open, closeLaunch]);

  if (!composer.open) return null;

  const rule = draft.mode === "in" ? rules.find((item) => item.serviceId === draft.serviceId && item.payerId === draft.payerId) ?? null : null;
  const chosenMethod = methods.find((item) => item.id === draft.methodId) ?? null;
  const chosenPlan = payers.find((item) => item.id === draft.payerId) ?? null;
  const amount = parseAmount(draft.amount);
  const balance = accountBalance(draft.accountId, movements, accounts);
  const signed = draft.mode === "in" ? 1 : -1;
  const nextBalance = amount == null ? balance : balance + signed * amount;
  const editing = Boolean(composer.editId);
  const destinations = accounts.filter((item) => item.id !== draft.accountId);
  const visibleCategories = categories.filter((item) => (draft.mode === "in" ? item.direction === "in" : item.direction === "out" && item.id !== "distribuicao"));

  function patch(partial: Partial<Draft>, reapply = false) {
    setDraft((current) => {
      const next = { ...current, ...partial };
      if (partial.mode === "retirada") {
        const partner = useFinance.getState().partners.find((item) => item.id === next.partnerId) ?? useFinance.getState().partners[0];
        return {
          ...next,
          nf: "nao",
          serviceId: "",
          payerId: "",
          categoryId: "distribuicao",
          partnerId: partner?.id ?? "",
          party: partner?.name ?? next.party,
          description: next.description && next.description !== "" ? next.description : "Retirada de lucros",
        };
      }
      if (partial.mode === "out") {
        const outCategory = useFinance.getState().categories.find((item) => item.direction === "out" && item.id !== "distribuicao");
        return { ...next, nf: "nao", serviceId: "", payerId: "", partnerId: "", counterAccountId: "", categoryId: outCategory?.id ?? "" };
      }
      if (partial.mode === "transferencia") {
        const other = useFinance.getState().accounts.find((item) => item.id !== next.accountId);
        return {
          ...next,
          nf: "nao",
          serviceId: "",
          payerId: "",
          partnerId: "",
          categoryId: "",
          methodId: "transferencia",
          counterAccountId: next.counterAccountId && next.counterAccountId !== next.accountId ? next.counterAccountId : other?.id ?? "",
          description: next.description || "Transferência entre contas",
        };
      }
      if (partial.mode === "in" && !next.serviceId) {
        next.serviceId = services[0]?.id ?? "";
        next.payerId = next.payerId || payers[0]?.id || "";
      }
      return reapply && next.mode === "in" ? applyRule(next, useFinance.getState(), "payerId" in partial || "serviceId" in partial) : next;
    });
  }

  function save() {
    const parsed = parseAmount(draft.amount);
    if (parsed == null) {
      toast.error("Informe um valor maior que zero.");
      return;
    }
    if (!draft.description.trim()) {
      toast.error("Escreva uma descrição.");
      return;
    }
    if (!draft.accountId) {
      toast.error("Escolha a conta.");
      return;
    }
    if (draft.mode === "retirada" && !draft.partnerId) {
      toast.error("Escolha o sócio.");
      return;
    }
    if (draft.mode === "transferencia" && (!draft.counterAccountId || draft.counterAccountId === draft.accountId)) {
      toast.error("Escolha uma conta de destino diferente.");
      return;
    }
    const movement: Movement = {
      id: composer.editId ?? `m-${crypto.randomUUID()}`,
      at: draft.at,
      time: draft.time || "08:00",
      direction: draft.mode === "in" ? "in" : "out",
      nature: draft.mode === "retirada" ? "retirada" : draft.mode === "transferencia" ? "transferencia" : "operacao",
      amount: parsed,
      categoryId: draft.mode === "retirada" ? "distribuicao" : draft.mode === "transferencia" ? "" : draft.categoryId,
      methodId: draft.mode === "transferencia" ? "transferencia" : draft.methodId,
      accountId: draft.accountId,
      centerId: draft.centerId,
      description: draft.description.trim(),
      party: draft.party.trim(),
      serviceId: draft.mode === "in" ? draft.serviceId : "",
      payerId: draft.mode === "in" ? draft.payerId : "",
      partnerId: draft.mode === "retirada" ? draft.partnerId : "",
      counterAccountId: draft.mode === "transferencia" ? draft.counterAccountId : "",
      subcategoryId: draft.mode === "transferencia" || draft.mode === "retirada" ? "" : draft.subcategoryId,
      supplierId: draft.mode === "out" ? draft.supplierId : "",
      receiptName: file?.name || draft.receiptName,
      nf: draft.mode === "in" ? draft.nf : "nao",
      billId: draft.billId,
      patientId: draft.patientId ?? "",
      budgetId: draft.budgetId ?? "",
      sessionId: draft.sessionId ?? "",
      nfNumber: (draft.nfNumber ?? "").trim(),
      billed: parseAmount(draft.billed ?? "") ?? parsed,
      batchId: movements.find((item) => item.id === composer.editId)?.batchId ?? "",
      ...(draft.mode === "in"
        ? settlementOf(parsed, methods.find((item) => item.id === (draft.methodId)), draft.at, movements.find((item) => item.id === composer.editId)?.settledAt ?? "")
        : { fee: 0, settleAt: "", settledAt: "" }),
    };
    const error = saveMovement(movement);
    if (error) {
      toast.error(error);
      return;
    }
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") saveReceipt(movement.id, reader.result);
      };
      reader.readAsDataURL(file);
    }
    toast.success(composer.editId ? "Lançamento atualizado." : draft.mode === "retirada" ? "Retirada registrada. O lucro disponível já mudou." : "Lançamento registrado.");
    if (keep && !composer.editId) return;
    closeLaunch();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="Fechar lançamento" onClick={closeLaunch} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-panel"
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-xs text-muted">Entrada, conta ou retirada de lucros</p>
            <h2 className="text-2xl text-fg">{editing ? "Editar lançamento" : "Novo lançamento"}</h2>
          </div>
          <button type="button" onClick={closeLaunch} className="h-11 px-3 text-sm text-muted">
            Fechar
          </button>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["in", "Entrada"],
                ["out", "Conta"],
                ["retirada", "Retirada"],
                ["transferencia", "Transferir"],
              ] as Array<[LaunchMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => patch({ mode }, mode === "in")}
                className={"h-11 rounded-xl text-sm font-semibold " + (draft.mode === mode ? (mode === "in" || mode === "retirada" ? "bg-fg text-white" : mode === "transferencia" ? "border border-line bg-panel-2 text-fg" : "bg-mint text-white") : "border border-line text-fg")}
              >
                {label}
              </button>
            ))}
          </div>
          {draft.mode === "retirada" ? (
            <p className="rounded-xl bg-panel-2 px-3 py-3 text-sm text-fg">Sai do banco, mas não é despesa. Reduz o lucro disponível dos sócios na hora.</p>
          ) : null}
          {draft.mode === "transferencia" ? (
            <p className="rounded-xl bg-panel-2 px-3 py-3 text-sm text-fg">Sai de uma conta e entra em outra. O lucro e as retiradas não mudam.</p>
          ) : null}
          {draft.mode === "in" ? (
            <>
              <Field label="Serviço">
                <Select value={draft.serviceId} onChange={(serviceId) => patch({ serviceId }, true)} options={services} />
              </Field>
              <Field label="Convênio ou particular">
                <Select value={draft.payerId} onChange={(payerId) => patch({ payerId }, true)} options={payers} />
              </Field>
            </>
          ) : null}
          {draft.mode === "retirada" ? (
            <Field label="Sócio">
              <Select
                value={draft.partnerId}
                onChange={(partnerId) => patch({ partnerId, party: labelOf(partners, partnerId) })}
                options={partners}
              />
            </Field>
          ) : null}
          {draft.mode === "transferencia" ? null : (
            <Field label="Forma de pagamento">
              <Select value={draft.methodId} onChange={(methodId) => patch({ methodId }, draft.mode === "in")} options={methods} />
            </Field>
          )}
          {draft.mode === "in" ? (
            <p className="rounded-xl bg-panel-2 px-3 py-3 text-sm text-fg">
              {chosenPlan
                ? `${chosenPlan.name} cai em ${labelOf(accounts, chosenPlan.accountId || chosenMethod?.accountId || "")}${chosenPlan.receiveDays ? ` em ${chosenPlan.receiveDays} dias` : ""}.`
                : rule
                  ? `Cai em ${labelOf(accounts, rule.accountId)}.`
                  : "Sem preço neste plano. Informe valor e conta."}
              {chosenMethod && methodFee(chosenMethod) > 0 && amount != null
                ? ` Taxas ${String(methodFee(chosenMethod)).replace(".", ",")}%. Líquido ${money(methodNet(amount, chosenMethod))}.`
                : ""}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data">
              <input className={field} type="date" value={draft.at} onChange={(event) => patch({ at: event.target.value })} required />
            </Field>
            <Field label="Hora">
              <input className={field} type="time" value={draft.time} onChange={(event) => patch({ time: event.target.value })} required />
            </Field>
          </div>
          <Field label={draft.mode === "in" ? "Valor que entrou" : "Valor"}>
            <input className={field + " tabular-nums"} inputMode="decimal" value={draft.amount} onChange={(event) => patch({ amount: event.target.value })} placeholder="0,00" required />
          </Field>
          {draft.mode === "in" ? (
            <>
              <Field label="Cliente">
                <Select value={draft.patientId ?? ""} onChange={(patientId) => patch({ patientId, party: labelOf(patients, patientId) || draft.party })} options={[{ id: "", name: "Sem cliente" }, ...patients]} />
              </Field>
              <Field label="Valor cobrado do plano">
                <input className={field + " tabular-nums"} inputMode="decimal" value={draft.billed ?? ""} onChange={(event) => patch({ billed: event.target.value })} placeholder="Igual ao que entrou, se não houve glosa" />
              </Field>
            </>
          ) : null}
          {draft.mode !== "retirada" && draft.mode !== "transferencia" ? (
            <>
              <Field label="Categoria">
                <Select value={draft.categoryId} onChange={(categoryId) => patch({ categoryId })} options={visibleCategories} />
              </Field>
              <Field label="Subcategoria">
                <Select
                  value={draft.subcategoryId}
                  onChange={(subcategoryId) => patch({ subcategoryId })}
                  options={[{ id: "", name: "Sem subcategoria" }, ...subcategories.filter((item) => !draft.categoryId || item.categoryId === draft.categoryId)]}
                />
              </Field>
            </>
          ) : null}
          {draft.mode === "out" ? (
            <Field label="Fornecedor">
              <Select value={draft.supplierId} onChange={(supplierId) => patch({ supplierId })} options={[{ id: "", name: "Sem fornecedor" }, ...suppliers]} />
            </Field>
          ) : null}
          <Field label={draft.mode === "transferencia" ? "Conta de origem" : "Conta"}>
            <Select value={draft.accountId} onChange={(accountId) => patch({ accountId, counterAccountId: draft.counterAccountId === accountId ? "" : draft.counterAccountId })} options={accounts} />
          </Field>
          {draft.mode === "transferencia" ? (
            <Field label="Conta de destino">
              <Select value={draft.counterAccountId} onChange={(counterAccountId) => patch({ counterAccountId })} options={destinations} />
            </Field>
          ) : null}
          <Field label="Centro de custo">
            <Select value={draft.centerId} onChange={(centerId) => patch({ centerId })} options={centers} />
          </Field>
          <Field label="Comprovante">
            <input
              className={field}
              type="file"
              accept="image/*,.pdf"
              onChange={(event) => {
                const picked = event.target.files?.[0] ?? null;
                setFile(picked);
                patch({ receiptName: picked?.name ?? draft.receiptName });
              }}
            />
            {draft.receiptName ? <p className="mt-1 text-xs text-muted">{draft.receiptName}</p> : null}
            {composer.editId && receipts[composer.editId] ? (
              <a className="mt-1 inline-block text-sm text-fg" href={receipts[composer.editId]} download={draft.receiptName || "comprovante"}>
                Abrir comprovante
              </a>
            ) : null}
          </Field>
          <Field label="Descrição">
            <input className={field} value={draft.description} onChange={(event) => patch({ description: event.target.value })} required />
          </Field>
          <Field label={draft.mode === "in" ? "Paciente" : "Favorecido"}>
            <input className={field} value={draft.party} onChange={(event) => patch({ party: event.target.value })} />
          </Field>
          {draft.mode === "in" ? (
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["emitida", "Emitida"],
                  ["pendente", "Sem nota"],
                  ["nao", "Não se aplica"],
                ] as Array<[NfStatus, string]>
              ).map(([value, text]) => (
                <button key={value} type="button" onClick={() => patch({ nf: value })} className={"h-11 rounded-xl px-2 text-xs font-medium " + (draft.nf === value ? "bg-panel-2 text-fg" : "border border-line text-muted")}>
                  {text}
                </button>
              ))}
            </div>
          ) : null}
          {draft.mode === "in" && draft.nf === "emitida" ? (
            <Field label="Número da nota">
              <input className={field} value={draft.nfNumber ?? ""} onChange={(event) => patch({ nfNumber: event.target.value })} placeholder="Ex. 1542" />
            </Field>
          ) : null}
          {draft.mode !== "in" && amount != null && nextBalance < 0 ? <p className="text-sm text-clay">A conta fica negativa depois deste lançamento.</p> : null}
          {!editing ? (
            <label className="flex h-11 items-center gap-3 text-sm text-muted">
              <input type="checkbox" checked={keep} onChange={(event) => setKeep(event.target.checked)} />
              Manter aberto
            </label>
          ) : null}
        </div>
        <footer className="flex gap-2 border-t border-line p-4">
          {editing ? (
            <button
              type="button"
              onClick={() => {
                if (!armed) {
                  setArmed(true);
                  return;
                }
                if (composer.editId) removeMovement(composer.editId);
                toast.success("Lançamento excluído.");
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
    </div>
  );
}

function applyRule(
  draft: Draft,
  state: {
    rules: ReturnType<typeof useFinance.getState>["rules"];
    services: ReturnType<typeof useFinance.getState>["services"];
    payers: ReturnType<typeof useFinance.getState>["payers"];
    methods: ReturnType<typeof useFinance.getState>["methods"];
    categories: ReturnType<typeof useFinance.getState>["categories"];
  },
  fromPlan: boolean,
): Draft {
  const payer = state.payers.find((item) => item.id === draft.payerId);
  const methodId = fromPlan && payer?.methodId ? payer.methodId : draft.methodId;
  const method = state.methods.find((item) => item.id === methodId);
  const accountId = fromPlan ? payer?.accountId || method?.accountId || draft.accountId : method?.accountId || payer?.accountId || draft.accountId;
  const price =
    state.rules.find((item) => item.serviceId === draft.serviceId && item.payerId === draft.payerId && item.methodId === methodId) ??
    state.rules.find((item) => item.serviceId === draft.serviceId && item.payerId === draft.payerId);
  const next = { ...draft, methodId, accountId };
  if (!price) return next;
  return {
    ...next,
    amount: formatMoneyInput(price.amount),
    accountId: accountId || price.accountId,
    categoryId: categoryForService(draft.serviceId, state.categories),
    description: `${labelOf(state.services, draft.serviceId)} · ${labelOf(state.payers, draft.payerId)}`,
    nf: methodId === "dinheiro" ? "pendente" : "emitida",
    billed: formatMoneyInput(price.amount),
  };
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {children}
    </label>
  );
}

export function Select({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: Array<{ id: string; name: string }> }) {
  return (
    <select className={field} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}

export const fieldClass = field;
