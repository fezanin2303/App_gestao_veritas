import { create } from "zustand";
import type { Account, AuditEvent, Bill, Category, Method, Movement, Named, Partner, Payer, Period, Role, Rule, StockItem, StockMove } from "@/lib/finance/data";
import {
  TODAY,
  blankMethod,
  blankPayer,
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
  subcategories: Named[];
  partners: Partner[];
  rules: Rule[];
  bills: Bill[];
  movements: Movement[];
  receipts: Record<string, string>;
  items: StockItem[];
  stockMoves: StockMove[];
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
  saveMovement: (movement: Movement) => void;
  removeMovement: (id: string) => void;
  setNf: (id: string, nf: Movement["nf"]) => void;
  saveReceipt: (id: string, data: string) => void;
  settleMovement: (id: string) => void;
  saveAccount: (account: Account) => void;
  removeAccount: (id: string) => string | null;
  saveCategory: (category: Category) => void;
  removeCategory: (id: string) => string | null;
  saveNamed: (bucket: "services" | "centers" | "suppliers" | "subcategories", item: Named) => void;
  removeNamed: (bucket: "services" | "centers" | "suppliers" | "subcategories", id: string) => string | null;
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
  subcategories: Named[];
  partners: Partner[];
  rules: Rule[];
  bills: Bill[];
  movements: Movement[];
  receipts: Record<string, string>;
  items: StockItem[];
  stockMoves: StockMove[];
};

function trace(state: { role: Role; audit: AuditEvent[] }, text: string): AuditEvent[] {
  return [{ id: newId("aud"), at: new Date().toISOString(), role: state.role, text }, ...state.audit].slice(0, 200);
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
      saveMovement: (movement) =>
        set((state) => ({
          movements: upsert(state.movements, movement),
          audit: trace(state, movement.nature === "transferencia" ? `Transferência: ${movement.description}` : movement.nature === "retirada" ? `Retirada: ${movement.description}` : `Lançamento: ${movement.description}`),
        })),
      removeMovement: (id) =>
        set((state) => {
          const found = state.movements.find((item) => item.id === id);
          const receipts = { ...state.receipts };
          delete receipts[id];
          return {
            movements: state.movements.filter((item) => item.id !== id),
            receipts,
            composer: { open: false, editId: null, preset: null },
            audit: trace(state, `Excluiu ${found?.description ?? "um lançamento"}`),
          };
        }),
      setNf: (id, nf) =>
        set((state) => {
          const found = state.movements.find((item) => item.id === id);
          return {
            movements: state.movements.map((item) => (item.id === id ? { ...item, nf } : item)),
            audit: trace(state, nf === "emitida" ? `Nota emitida em ${found?.description ?? "entrada"}` : `Nota pendente em ${found?.description ?? "entrada"}`),
          };
        }),
      saveReceipt: (id, data) => set((state) => ({ receipts: { ...state.receipts, [id]: data } })),
      settleMovement: (id) =>
        set((state) => {
          const found = state.movements.find((item) => item.id === id);
          return {
            movements: state.movements.map((item) => (item.id === id ? { ...item, settledAt: TODAY } : item)),
            audit: trace(state, `Recebido: ${found?.description ?? "lançamento"}`),
          };
        }),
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
          (bucket === "services" && (state.movements.some((item) => item.serviceId === id) || state.rules.some((item) => item.serviceId === id))) ||
          (bucket === "centers" && (state.movements.some((item) => item.centerId === id) || state.bills.some((item) => item.centerId === id))) ||
          (bucket === "suppliers" && state.movements.some((item) => item.supplierId === id)) ||
          (bucket === "subcategories" && state.movements.some((item) => item.subcategoryId === id));
        if (used) return "Este item está em uso. Renomeie, ou troque os lançamentos antes de excluir.";
        set({ [bucket]: list.filter((item) => item.id !== id), editor: null });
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
        if (state.stockMoves.some((move) => move.itemId === id && move.note !== "Saldo inicial")) {
          return "Este item já teve movimento. Ajuste a quantidade em vez de excluir.";
        }
        set({
          items: state.items.filter((item) => item.id !== id),
          stockMoves: state.stockMoves.filter((move) => move.itemId !== id),
          editor: null,
        });
        return null;
      },
      adjustStock: (itemId, qty, note, at) =>
        set((state) => {
          const item = state.items.find((entry) => entry.id === itemId);
          return {
            stockMoves: [...state.stockMoves, { id: newId("est"), at, itemId, qty, note: note.trim() || (qty > 0 ? "Entrada" : "Saída") }],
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
        };
        set({
          movements: [...state.movements, movement],
          stockMoves: [...state.stockMoves, { id: newId("est"), at, itemId, qty, note: "Compra" }],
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
          movements: payload.movements,
          receipts: payload.receipts ?? {},
          items: payload.items ?? [],
          stockMoves: payload.stockMoves ?? [],
          audit: trace(state, "Restaurou uma cópia da base."),
          editor: null,
          composer: { open: false, editId: null, preset: null },
        }));
        return null;
      },
    }),
);
