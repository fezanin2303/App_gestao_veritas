import { create } from "zustand";
import type { Account, AuditEvent, Batch, Bill, Budget, Category, ClinicUser, FunnelColumn, Method, Movement, Named, Partner, Patient, Payer, Period, Recipe, Role, Rule, Session, StockItem, StockMove, Subcategory } from "@/lib/finance/data";
import {
  TODAY,
  blankMethod,
  blankPayer,
  defaultColumns,
  hashPassword,
  isMonthClosed,
  newId,
  seedAccounts,
  seedAudit,
  seedBills,
  seedCategories,
  seedCenters,
  seedItems,
  seedMethods,
  seedMovements,
  seedPartners,
  seedPayers,
  seedRules,
  seedServices,
  seedStockMoves,
} from "@/lib/finance/data";

export type LaunchMode = "in" | "out" | "retirada" | "transferencia";

export type LaunchPreset = {
  mode: LaunchMode;
  at: string;
  time: string;
  amount: string;
  categoryId: string;
  methodId: string;
  accountId: string;
  centerId: string;
  description: string;
  party: string;
  serviceId: string;
  payerId: string;
  partnerId: string;
  counterAccountId: string;
  subcategoryId: string;
  supplierId: string;
  receiptName: string;
  nf: Movement["nf"];
  billId: string;
  patientId?: string;
  budgetId?: string;
  sessionId?: string;
  nfNumber?: string;
  billed?: string;
};

export type EditorKind = "account" | "category" | "service" | "payer" | "method" | "center" | "rule" | "bill" | "partner" | "item" | "supplier" | "subcategory";
export type EditorState = { kind: EditorKind; id: string | null } | null;
type Composer = { open: boolean; editId: string | null; preset: LaunchPreset | null };

export type FinanceState = {
  role: Role;
  period: Period;
  tourHidden: boolean;
  accounts: Account[];
  categories: Category[];
  services: Named[];
  payers: Payer[];
  methods: Method[];
  centers: Named[];
  suppliers: Named[];
  subcategories: Subcategory[];
  partners: Partner[];
  rules: Rule[];
  bills: Bill[];
  movements: Movement[];
  receipts: Record<string, string>;
  items: StockItem[];
  stockMoves: StockMove[];
  recipes: Recipe[];
  patients: Patient[];
  columns: FunnelColumn[];
  budgets: Budget[];
  sessions: Session[];
  batches: Batch[];
  users: ClinicUser[];
  sessionUserId: string;
  closedThrough: string;
  audit: AuditEvent[];
  composer: Composer;
  editor: EditorState;
  setRole: (role: Role) => void;
  setPeriod: (period: Period) => void;
  hideTour: () => void;
  openLaunch: (opts?: { editId?: string; preset?: LaunchPreset }) => void;
  closeLaunch: () => void;
  openEditor: (editor: Exclude<EditorState, null>) => void;
  closeEditor: () => void;
  saveMovement: (movement: Movement) => string | null;
  removeMovement: (id: string) => string | null;
  setNf: (id: string, nf: Movement["nf"]) => void;
  saveReceipt: (id: string, data: string) => void;
  settleMovement: (id: string) => string | null;
  settleBatch: (input: { movementIds: string[]; amount: number; accountId: string; at: string; payerId: string; note: string }) => string | null;
  savePatient: (patient: Patient) => void;
  removePatient: (id: string) => string | null;
  saveColumn: (column: FunnelColumn) => void;
  removeColumn: (id: string) => string | null;
  saveBudget: (budget: Budget) => void;
  moveBudget: (id: string, columnId: string, when?: string, time?: string) => void;
  removeBudget: (id: string) => void;
  saveSession: (session: Session) => void;
  removeSession: (id: string) => string | null;
  createUser: (input: { name: string; role: Role; password: string }) => string | null;
  removeUser: (id: string) => string | null;
  login: (name: string, password: string) => string | null;
  logout: () => void;
  closeMonth: (ym: string) => void;
  reopenMonth: () => void;
  saveAccount: (account: Account) => void;
  removeAccount: (id: string) => string | null;
  saveCategory: (category: Category) => void;
  removeCategory: (id: string) => string | null;
  saveNamed: (bucket: "services" | "centers" | "suppliers", item: Named) => void;
  removeNamed: (bucket: "services" | "centers" | "suppliers", id: string) => string | null;
  saveSubcategory: (item: Subcategory) => void;
  removeSubcategory: (id: string) => string | null;
  saveMethod: (method: Method) => void;
  removeMethod: (id: string) => string | null;
  savePlan: (payer: Payer, prices: Array<{ serviceId: string; amount: number }>) => void;
  removePayer: (id: string) => string | null;
  savePartner: (partner: Partner) => void;
  removePartner: (id: string) => string | null;
  saveRule: (rule: Rule) => void;
  removeRule: (id: string) => void;
  saveBill: (bill: Bill) => void;
  removeBill: (id: string) => void;
  saveItem: (item: StockItem) => void;
  removeItem: (id: string) => string | null;
  saveRecipe: (recipe: Recipe) => void;
  removeRecipe: (id: string) => void;
  adjustStock: (itemId: string, qty: number, note: string, at: string) => void;
  buyStock: (input: { itemId: string; qty: number; amount: number; accountId: string; at: string }) => void;
  loadBackup: (payload: BackupPayload) => string | null;
};

export type BackupPayload = {
  accounts: Account[];
  categories: Category[];
  services: Named[];
  payers: Payer[];
  methods: Method[];
  centers: Named[];
  suppliers: Named[];
  subcategories: Subcategory[];
  partners: Partner[];
  rules: Rule[];
  bills: Bill[];
  movements: Movement[];
  receipts: Record<string, string>;
  items: StockItem[];
  stockMoves: StockMove[];
  recipes: Recipe[];
  patients: Patient[];
  columns: FunnelColumn[];
  budgets: Budget[];
  sessions: Session[];
  batches: Batch[];
  users: ClinicUser[];
  closedThrough: string;
};

function trace(state: { role: Role; audit: AuditEvent[] }, text: string): AuditEvent[] {
  return [{ id: newId("aud"), at: new Date().toISOString(), role: state.role, text }, ...state.audit].slice(0, 200);
}

function blocked(state: { role: Role; closedThrough: string }, at: string): string | null {
  return state.role === "secretaria" && isMonthClosed(at, state.closedThrough) ? "Mês fechado. A secretária vê, mas não altera." : null;
}

function stockFor(state: { stockMoves: StockMove[]; recipes: Recipe[] }, movement: Movement): StockMove[] {
  const rest = state.stockMoves.filter((move) => move.movementId !== movement.id);
  if (movement.direction !== "in" || movement.nature !== "operacao" || !movement.serviceId) return rest;
  const used = state.recipes
    .filter((recipe) => recipe.serviceId === movement.serviceId)
    .map((recipe) => ({
      id: newId("est"),
      at: movement.at,
      itemId: recipe.itemId,
      qty: -Math.abs(recipe.qty),
      note: `Uso no atendimento · ${movement.description}`,
      movementId: movement.id,
    }));
  return [...rest, ...used];
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((entry) => entry.id === item.id) ? list.map((entry) => (entry.id === item.id ? item : entry)) : [...list, item];
}

export const useFinance = create<FinanceState>()((set, get) => ({
      role: "gestor",
      period: "tudo",
      tourHidden: true,
      accounts: seedAccounts,
      categories: seedCategories,
      services: seedServices,
      payers: seedPayers,
      methods: seedMethods,
      centers: seedCenters,
      suppliers: [],
      subcategories: [],
      partners: seedPartners,
      rules: seedRules,
      bills: seedBills,
      movements: seedMovements,
      receipts: {},
      items: seedItems,
      stockMoves: seedStockMoves,
      recipes: [],
      patients: [],
      columns: defaultColumns,
      budgets: [],
      sessions: [],
      batches: [],
      users: [],
      sessionUserId: "",
      closedThrough: "",
      audit: seedAudit,
      composer: { open: false, editId: null, preset: null },
      editor: null,
      setRole: (role) => set({ role }),
      setPeriod: (period) => set({ period }),
      hideTour: () => set({ tourHidden: true }),
      openLaunch: (opts) => set({ editor: null, composer: { open: true, editId: opts?.editId ?? null, preset: opts?.preset ?? null } }),
      closeLaunch: () => set({ composer: { open: false, editId: null, preset: null } }),
      openEditor: (editor) => set({ editor, composer: { open: false, editId: null, preset: null } }),
      closeEditor: () => set({ editor: null }),
      saveMovement: (movement) => {
        const state = get();
        const error = blocked(state, movement.at);
        if (error) return error;
        set({
          movements: upsert(state.movements, movement),
          stockMoves: stockFor(state, movement),
          sessions: movement.sessionId
            ? state.sessions.map((item) => (item.id === movement.sessionId ? { ...item, movementId: movement.id, status: "realizada" } : item))
            : state.sessions,
          budgets: movement.budgetId ? state.budgets.map((budget) => (budget.id === movement.budgetId ? { ...budget, movementId: movement.id } : budget)) : state.budgets,
          audit: trace(state, movement.nature === "transferencia" ? `Transferência: ${movement.description}` : movement.nature === "retirada" ? `Retirada: ${movement.description}` : `Lançamento: ${movement.description}`),
        });
        return null;
      },
      removeMovement: (id) => {
        const state = get();
        const found = state.movements.find((item) => item.id === id);
        const error = blocked(state, found?.at ?? TODAY);
        if (error) return error;
        const receipts = { ...state.receipts };
        delete receipts[id];
        set({
          movements: state.movements.filter((item) => item.id !== id),
          stockMoves: state.stockMoves.filter((move) => move.movementId !== id),
          sessions: state.sessions.map((item) => (item.movementId === id ? { ...item, movementId: "", status: "agendada" } : item)),
          budgets: state.budgets.map((budget) => (budget.movementId === id ? { ...budget, movementId: "" } : budget)),
          receipts,
          composer: { open: false, editId: null, preset: null },
          audit: trace(state, `Excluiu ${found?.description ?? "um lançamento"}`),
        });
        return null;
      },
      setNf: (id, nf) =>
        set((state) => {
          const found = state.movements.find((item) => item.id === id);
          return {
            movements: state.movements.map((item) => (item.id === id ? { ...item, nf } : item)),
            audit: trace(state, nf === "emitida" ? `Nota emitida em ${found?.description ?? "entrada"}` : `Nota pendente em ${found?.description ?? "entrada"}`),
          };
        }),
      saveReceipt: (id, data) => set((state) => ({ receipts: { ...state.receipts, [id]: data } })),
      settleMovement: (id) => {
        const state = get();
        const found = state.movements.find((item) => item.id === id);
        const error = blocked(state, TODAY);
        if (error) return error;
        set({
          movements: state.movements.map((item) => (item.id === id ? { ...item, settledAt: TODAY } : item)),
          audit: trace(state, `Recebido: ${found?.description ?? "lançamento"}`),
        });
        return null;
      },
      settleBatch: ({ movementIds, amount, accountId, at, payerId, note }) => {
        const state = get();
        const error = blocked(state, at);
        if (error) return error;
        const chosen = state.movements.filter((item) => movementIds.includes(item.id));
        if (chosen.length === 0) return "Selecione ao menos uma consulta.";
        const expected = chosen.reduce((sum, item) => sum + item.amount, 0);
        const batchId = newId("lote");
        let left = Math.round(amount * 100) / 100;
        const movements = state.movements.map((item) => {
          const index = chosen.findIndex((entry) => entry.id === item.id);
          if (index < 0) return item;
          const received = index === chosen.length - 1 ? left : Math.round((expected > 0 ? (item.amount / expected) * amount : amount / chosen.length) * 100) / 100;
          left = Math.round((left - received) * 100) / 100;
          return { ...item, billed: item.billed || item.amount, amount: received, accountId: accountId || item.accountId, settledAt: at, batchId };
        });
        set({
          movements,
          batches: [...state.batches, { id: batchId, at, payerId, accountId, amount, note, movementIds }],
          audit: trace(state, `Lote recebido: ${note || payerId || "convênio"}`),
        });
        return null;
      },
      savePatient: (patient) => set((state) => ({ patients: upsert(state.patients, patient) })),
      removePatient: (id) => {
        const state = get();
        if (state.budgets.some((item) => item.patientId === id) || state.movements.some((item) => item.patientId === id)) {
          return "Esta cliente está em orçamento ou no caixa. Renomeie, ou apague esses vínculos antes.";
        }
        set({ patients: state.patients.filter((item) => item.id !== id) });
        return null;
      },
      saveColumn: (column) => set((state) => ({ columns: upsert(state.columns, column) })),
      removeColumn: (id) => {
        const state = get();
        if (state.budgets.some((item) => item.columnId === id)) return "Há orçamentos nesta coluna. Mova-os antes de excluir.";
        if (state.columns.length <= 1) return "O funil precisa de ao menos uma coluna.";
        set({ columns: state.columns.filter((item) => item.id !== id) });
        return null;
      },
      saveBudget: (budget) => set((state) => ({ budgets: upsert(state.budgets, budget), audit: trace(state, `Orçamento de ${state.patients.find((item) => item.id === budget.patientId)?.name ?? "cliente"}`) })),
      moveBudget: (id, columnId, when, time) =>
        set((state) => ({
          budgets: state.budgets.map((item) => (item.id === id ? { ...item, columnId, when: when ?? item.when, time: time ?? item.time } : item)),
        })),
      removeBudget: (id) => set((state) => ({ budgets: state.budgets.filter((item) => item.id !== id), sessions: state.sessions.filter((item) => item.budgetId !== id) })),
      saveSession: (session) => set((state) => ({ sessions: upsert(state.sessions, session) })),
      removeSession: (id) => {
        const state = get();
        if (state.sessions.some((item) => item.id === id && item.movementId)) return "Esta sessão já está no caixa. Apague o lançamento antes.";
        set({ sessions: state.sessions.filter((item) => item.id !== id) });
        return null;
      },
      createUser: ({ name, role, password }) => {
        const clean = name.trim();
        if (!clean || password.trim().length < 4) return "Informe o nome e uma senha de 4 caracteres.";
        const state = get();
        if (state.users.some((item) => item.name.toLowerCase() === clean.toLowerCase())) return "Já existe alguém com este nome.";
        const user = { id: newId("usr"), name: clean, role, password: hashPassword(password.trim()) };
        set({ users: [...state.users, user], sessionUserId: state.users.length === 0 ? user.id : state.sessionUserId, role: state.users.length === 0 ? role : state.role });
        return null;
      },
      removeUser: (id) => {
        const state = get();
        if (state.users.filter((item) => item.role === "admin").length === 1 && state.users.find((item) => item.id === id)?.role === "admin") {
          return "O consultório precisa de um admin.";
        }
        set({ users: state.users.filter((item) => item.id !== id), sessionUserId: state.sessionUserId === id ? "" : state.sessionUserId });
        return null;
      },
      login: (name, password) => {
        const state = get();
        const user = state.users.find((item) => item.name.toLowerCase() === name.trim().toLowerCase() && item.password === hashPassword(password));
        if (!user) return "Nome ou senha não conferem.";
        set({ sessionUserId: user.id, role: user.role });
        return null;
      },
      logout: () => set({ sessionUserId: "" }),
      closeMonth: (ym) => set((state) => ({ closedThrough: ym, audit: trace(state, `Fechou o mês ${ym}`) })),
      reopenMonth: () => set((state) => ({ closedThrough: "", audit: trace(state, "Reabriu os meses") })),
      saveAccount: (account) => set((state) => ({ accounts: upsert(state.accounts, account) })),
      removeAccount: (id) => {
        const state = get();
        if (state.movements.some((item) => item.accountId === id || item.counterAccountId === id) || state.rules.some((item) => item.accountId === id) || state.bills.some((item) => item.accountId === id)) {
          return "Esta conta está em uso. Renomeie, ou troque os lançamentos antes de excluir.";
        }
        set({ accounts: state.accounts.filter((item) => item.id !== id), editor: null });
        return null;
      },
      saveCategory: (category) => set((state) => ({ categories: upsert(state.categories, category) })),
      removeCategory: (id) => {
        const state = get();
        if (state.movements.some((item) => item.categoryId === id) || state.bills.some((item) => item.categoryId === id)) {
          return "Esta categoria está em uso. Você pode renomeá-la.";
        }
        set({ categories: state.categories.filter((item) => item.id !== id), editor: null });
        return null;
      },
      saveNamed: (bucket, item) => set((state) => ({ [bucket]: upsert(state[bucket], item) })),
      removeNamed: (bucket, id) => {
        const state = get();
        const list = state[bucket];
        const used =
          (bucket === "services" && (state.movements.some((item) => item.serviceId === id) || state.rules.some((item) => item.serviceId === id) || state.recipes.some((item) => item.serviceId === id) || state.budgets.some((budget) => budget.lines.some((line) => line.serviceId === id)))) ||
          (bucket === "centers" && (state.movements.some((item) => item.centerId === id) || state.bills.some((item) => item.centerId === id))) ||
          (bucket === "suppliers" && state.movements.some((item) => item.supplierId === id));
        if (used) return "Este item está em uso. Renomeie, ou troque os lançamentos antes de excluir.";
        set({ [bucket]: list.filter((item) => item.id !== id), editor: null });
        return null;
      },
      saveSubcategory: (item) => set((state) => ({ subcategories: upsert(state.subcategories, item) })),
      removeSubcategory: (id) => {
        const state = get();
        if (state.movements.some((item) => item.subcategoryId === id)) return "Esta subcategoria está em lançamentos. Renomeie, ou troque os lançamentos antes.";
        set({ subcategories: state.subcategories.filter((item) => item.id !== id), editor: null });
        return null;
      },
      saveMethod: (method) => set((state) => ({ methods: upsert(state.methods, method) })),
      removeMethod: (id) => {
        const state = get();
        if (state.movements.some((item) => item.methodId === id) || state.rules.some((item) => item.methodId === id) || state.bills.some((item) => item.methodId === id) || state.payers.some((item) => item.methodId === id)) {
          return "Esta forma está em uso. Renomeie, ou troque os lançamentos antes de excluir.";
        }
        set({ methods: state.methods.filter((item) => item.id !== id), editor: null });
        return null;
      },
      savePlan: (payer, prices) =>
        set((state) => {
          const next = prices
            .filter((item) => item.amount > 0)
            .map((item) => ({
              id: `regra-${payer.id}-${item.serviceId}`,
              serviceId: item.serviceId,
              payerId: payer.id,
              methodId: payer.methodId,
              accountId: payer.accountId,
              amount: item.amount,
            }));
          return {
            payers: upsert(state.payers, payer),
            rules: [...state.rules.filter((item) => item.payerId !== payer.id), ...next],
          };
        }),
      removePayer: (id) => {
        const state = get();
        if (state.movements.some((item) => item.payerId === id)) return "Este plano está em lançamentos. Renomeie, ou troque os lançamentos antes.";
        set({
          payers: state.payers.filter((item) => item.id !== id),
          rules: state.rules.filter((item) => item.payerId !== id),
          editor: null,
        });
        return null;
      },
      savePartner: (partner) => set((state) => ({ partners: upsert(state.partners, partner) })),
      removePartner: (id) => {
        const state = get();
        if (state.movements.some((item) => item.partnerId === id)) return "Este sócio tem retiradas. Renomeie, ou apague as retiradas antes.";
        set({ partners: state.partners.filter((item) => item.id !== id), editor: null });
        return null;
      },
      saveRule: (rule) => set((state) => ({ rules: upsert(state.rules, rule) })),
      removeRule: (id) => set((state) => ({ rules: state.rules.filter((item) => item.id !== id), editor: null })),
      saveBill: (bill) => set((state) => ({ bills: upsert(state.bills, bill) })),
      removeBill: (id) => set((state) => ({ bills: state.bills.filter((item) => item.id !== id), editor: null })),
      saveItem: (item) => set((state) => ({ items: upsert(state.items, item) })),
      removeItem: (id) => {
        const state = get();
        if (state.stockMoves.some((move) => move.itemId === id && move.note !== "Saldo inicial") || state.recipes.some((recipe) => recipe.itemId === id)) {
          return "Este item já está ligado a um serviço ou a um movimento. Ajuste a quantidade em vez de excluir.";
        }
        set({
          items: state.items.filter((item) => item.id !== id),
          stockMoves: state.stockMoves.filter((move) => move.itemId !== id),
          editor: null,
        });
        return null;
      },
      saveRecipe: (recipe) => set((state) => ({ recipes: upsert(state.recipes, recipe) })),
      removeRecipe: (id) => set((state) => ({ recipes: state.recipes.filter((item) => item.id !== id) })),
      adjustStock: (itemId, qty, note, at) =>
        set((state) => {
          const item = state.items.find((entry) => entry.id === itemId);
          return {
            stockMoves: [...state.stockMoves, { id: newId("est"), at, itemId, qty, note: note.trim() || (qty > 0 ? "Entrada" : "Saída"), movementId: "" }],
            audit: trace(state, `${qty > 0 ? "Entrada" : "Uso"} de estoque: ${item?.name ?? "item"}`),
          };
        }),
      buyStock: ({ itemId, qty, amount, accountId, at }) => {
        const state = get();
        const item = state.items.find((entry) => entry.id === itemId);
        const movement: Movement = {
          id: newId("cmp"),
          at,
          time: "10:00",
          direction: "out",
          nature: "operacao",
          amount,
          categoryId: state.categories.find((entry) => entry.id === "operacional")?.id ?? state.categories.find((entry) => entry.direction === "out")?.id ?? "",
          methodId: state.methods[0]?.id ?? "pix",
          accountId,
          centerId: state.centers[0]?.id ?? "",
          description: `Compra de estoque · ${item?.name ?? "Item"}`,
          party: "",
          serviceId: "",
          payerId: "",
          partnerId: "",
          counterAccountId: "",
          nf: "nao",
          billId: "",
          subcategoryId: "",
          supplierId: "",
          receiptName: "",
          fee: 0,
          settleAt: "",
          settledAt: "",
          billed: 0,
          nfNumber: "",
          batchId: "",
          patientId: "",
          budgetId: "",
          sessionId: "",
        };
        set({
          movements: [...state.movements, movement],
          stockMoves: [...state.stockMoves, { id: newId("est"), at, itemId, qty, note: "Compra", movementId: movement.id }],
          audit: trace(state, `Compra de estoque: ${item?.name ?? "item"}`),
        });
      },
      loadBackup: (payload) => {
        if (!Array.isArray(payload.movements) || !Array.isArray(payload.accounts) || payload.accounts.length === 0) {
          return "Este arquivo não é uma cópia do Fluxo.";
        }
        set((state) => ({
          accounts: payload.accounts,
          categories: payload.categories ?? [],
          services: payload.services ?? [],
          payers: (payload.payers ?? []).map((item) => blankPayer(item)),
          methods: (payload.methods ?? []).map((item) => blankMethod(item)),
          centers: payload.centers ?? [],
          suppliers: payload.suppliers ?? [],
          subcategories: payload.subcategories ?? [],
          partners: payload.partners ?? [],
          rules: payload.rules ?? [],
          bills: payload.bills ?? [],
          items: (payload.items ?? []).map((item) => ({ ...item, lot: item.lot ?? "", expires: item.expires ?? "" })),
          stockMoves: (payload.stockMoves ?? []).map((item) => ({ ...item, movementId: item.movementId ?? "" })),
          recipes: payload.recipes ?? [],
          patients: payload.patients ?? [],
          columns: payload.columns?.length ? payload.columns : defaultColumns,
          budgets: payload.budgets ?? [],
          sessions: payload.sessions ?? [],
          batches: payload.batches ?? [],
          users: payload.users ?? state.users,
          closedThrough: payload.closedThrough ?? state.closedThrough,
          movements: payload.movements.map((item) => ({
            ...item,
            billed: item.billed || 0,
            nfNumber: item.nfNumber || "",
            batchId: item.batchId || "",
            patientId: item.patientId || "",
            budgetId: item.budgetId || "",
            sessionId: item.sessionId || "",
            fee: item.fee || 0,
            settleAt: item.settleAt || "",
            settledAt: item.settledAt || item.at,
          })),
          receipts: payload.receipts ?? {},
          audit: trace(state, "Restaurou uma cópia da base."),
          editor: null,
          composer: { open: false, editId: null, preset: null },
        }));
        return null;
      },
    }),
);
