import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export type Direction = "in" | "out";
export type Nature = "operacao" | "retirada" | "transferencia";
export type NfStatus = "emitida" | "pendente" | "nao";
export type Role = "secretaria" | "gestor" | "admin";
export type Period = "mes" | "anterior" | "tri" | "tudo";

export type Account = { id: string; name: string; detail: string; opening: number };
export type Category = { id: string; name: string; group: string; direction: Direction };
export type Named = { id: string; name: string };
export type Subcategory = { id: string; name: string; categoryId: string };
export type Method = {
  id: string;
  name: string;
  accountId: string;
  reconcileRate: number;
  machineRate: number;
  receiveDays: number;
  anticipation: boolean;
  anticipationRate: number;
};

export function blankMethod(partial: Partial<Method> & Pick<Method, "id" | "name">): Method {
  return {
    accountId: "",
    reconcileRate: 0,
    machineRate: 0,
    receiveDays: 0,
    anticipation: false,
    anticipationRate: 0,
    ...partial,
  };
}

export function methodFee(method: Method): number {
  return method.machineRate + method.reconcileRate + (method.anticipation ? method.anticipationRate : 0);
}

export function methodNet(amount: number, method: Method): number {
  return Math.round(amount * (1 - methodFee(method) / 100) * 100) / 100;
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  date.setDate(date.getDate() + Math.max(0, days));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function settlementOf(amount: number, method: Method | undefined, at: string, already = ""): { fee: number; settleAt: string; settledAt: string } {
  const wait = method ? (method.anticipation ? Math.min(method.receiveDays, 1) : method.receiveDays) : 0;
  const fee = method ? Math.round(amount * methodFee(method)) / 100 : 0;
  return { fee, settleAt: addDays(at, wait), settledAt: wait === 0 ? at : already };
}

export function netOf(item: Movement): number {
  return Math.round((item.amount - (item.fee || 0)) * 100) / 100;
}

export function pendingReceipts(list: Movement[]): Movement[] {
  return sorted(list.filter((item) => item.direction === "in" && item.nature === "operacao" && !item.settledAt));
}

export type Payer = {
  id: string;
  name: string;
  accountId: string;
  methodId: string;
  receiveDays: number;
};

export function blankPayer(partial: Partial<Payer> & Pick<Payer, "id" | "name">): Payer {
  return { accountId: "", methodId: "", receiveDays: 0, ...partial };
}
export type Partner = { id: string; name: string; share: number };
export type Rule = {
  id: string;
  serviceId: string;
  payerId: string;
  methodId: string;
  accountId: string;
  amount: number;
};
export type Movement = {
  id: string;
  at: string;
  time: string;
  direction: Direction;
  nature: Nature;
  amount: number;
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
  fee: number;
  settleAt: string;
  settledAt: string;
  billed: number;
  nfNumber: string;
  batchId: string;
  patientId: string;
  budgetId: string;
  sessionId: string;
  nf: NfStatus;
  billId: string;
};
export type Bill = {
  id: string;
  day: number;
  amount: number;
  categoryId: string;
  methodId: string;
  accountId: string;
  centerId: string;
  description: string;
  party: string;
  vary: boolean;
};
export type StockItem = {
  id: string;
  name: string;
  group: string;
  unit: string;
  minQty: number;
  cost: number;
  lot: string;
  expires: string;
};
export type StockMove = {
  id: string;
  at: string;
  itemId: string;
  qty: number;
  note: string;
  movementId: string;
};

export type Recipe = { id: string; serviceId: string; itemId: string; qty: number };

export type AuditEvent = { id: string; at: string; role: Role; text: string };

export type Patient = { id: string; name: string; phone: string; note: string };
export type BudgetLine = { id: string; serviceId: string; label: string; amount: number };
export type ColumnTone = "open" | "wait" | "lost" | "won" | "done";
export type FunnelColumn = { id: string; name: string; order: number; tone: ColumnTone };
export type Budget = {
  id: string;
  patientId: string;
  at: string;
  columnId: string;
  when: string;
  time: string;
  note: string;
  lines: BudgetLine[];
  movementId: string;
};

export type SessionStatus = "agendada" | "realizada" | "cancelada";
export type Session = {
  id: string;
  budgetId: string;
  patientId: string;
  label: string;
  at: string;
  time: string;
  status: SessionStatus;
  amount: number;
  movementId: string;
};
export type Batch = {
  id: string;
  at: string;
  payerId: string;
  accountId: string;
  amount: number;
  note: string;
  movementIds: string[];
};
export type ClinicUser = { id: string; name: string; role: Role; password: string };

export const defaultColumns: FunnelColumn[] = [
  { id: "col-orcamento", name: "Orçamento", order: 1, tone: "open" },
  { id: "col-contato", name: "Primeiro contato", order: 2, tone: "open" },
  { id: "col-retorno", name: "Aguardando retorno", order: 3, tone: "wait" },
  { id: "col-novo", name: "Novo contato", order: 4, tone: "wait" },
  { id: "col-desistiu", name: "Desistiu", order: 5, tone: "lost" },
  { id: "col-agendado", name: "Agendado", order: 6, tone: "won" },
  { id: "col-realizado", name: "Realizado", order: 7, tone: "done" },
];

export function budgetTotal(budget: Budget): number {
  return Math.round(budget.lines.reduce((sum, line) => sum + line.amount, 0) * 100) / 100;
}

export function glosaOf(item: Movement): number {
  const billed = item.billed || item.amount;
  return Math.round(Math.max(0, billed - item.amount) * 100) / 100;
}

export function isMonthClosed(at: string, closedThrough: string): boolean {
  if (!closedThrough || at.length < 7) return false;
  return at.slice(0, 7) <= closedThrough;
}

export function hashPassword(value: string): string {
  let hash = 5381;
  for (const char of value) hash = ((hash << 5) + hash) ^ char.charCodeAt(0);
  return `h${(hash >>> 0).toString(16)}`;
}

function localIso(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export const TODAY = localIso();
export const YEAR_START = `${new Date().getFullYear()}-01-01`;

export const ROLE_LABEL: Record<Role, string> = {
  secretaria: "Secretária",
  gestor: "Gestor",
  admin: "Admin",
};

export const seedAccounts: Account[] = [];
export const seedCategories: Category[] = [];
export const seedServices: Named[] = [];
export const seedPayers: Payer[] = [];
export const seedMethods: Method[] = [];
export const seedCenters: Named[] = [];
export const seedPartners: Partner[] = [];
export const seedRules: Rule[] = [];
export const seedBills: Bill[] = [];
export const seedItems: StockItem[] = [];

const rotation = [
  { serviceId: "consulta", payerId: "unimed", methodId: "pix" },
  { serviceId: "consulta", payerId: "particular", methodId: "dinheiro" },
  { serviceId: "consulta", payerId: "particular", methodId: "pix" },
  { serviceId: "consulta", payerId: "bradesco", methodId: "transferencia" },
  { serviceId: "consulta", payerId: "unimed", methodId: "transferencia" },
  { serviceId: "prenatal", payerId: "unimed", methodId: "pix" },
  { serviceId: "usg", payerId: "particular", methodId: "pix" },
  { serviceId: "consulta", payerId: "sulamerica", methodId: "transferencia" },
];

const parties = ["Ana M.", "Bianca R.", "Camila T.", "Daniela F.", "Elisa P.", "Fernanda K.", "Helena V.", "Irene S.", "Júlia A.", "Larissa O.", "Marina D.", "Olívia C."];
const times = ["08:00", "08:40", "09:20", "10:00", "10:40", "11:20"];
const MONTHS = ["2026-10", "2026-11", "2026-12"] as const;

export const PERIODS: { id: Period; label: string }[] = [
  { id: "mes", label: "Este mês" },
  { id: "anterior", label: "Mês anterior" },
  { id: "tri", label: "Trimestre" },
  { id: "tudo", label: "Ano" },
];

function monthBounds(date: Date): { start: string; end: string; label: string } {
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const label = date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return { start: `${date.getFullYear()}-${month}-01`, end: `${date.getFullYear()}-${month}-${String(last).padStart(2, "0")}`, label };
}

export function periodRange(period: Period): { start: string; end: string; label: string } {
  const now = new Date();
  if (period === "mes") return monthBounds(now);
  if (period === "anterior") return monthBounds(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  if (period === "tri") {
    const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const current = monthBounds(now);
    const from = monthBounds(start);
    return { start: from.start, end: current.end, label: "Últimos três meses" };
  }
  return { start: YEAR_START, end: TODAY, label: `Ano ${now.getFullYear()}` };
}

export function money(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export function formatMoneyInput(value: number): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function parseAmount(raw: string): number | null {
  const signed = parseSigned(raw);
  if (signed == null || signed <= 0) return null;
  return signed;
}

export function parseSigned(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s/g, "");
  if (!trimmed || trimmed === "-" || trimmed === "+") return null;
  const negative = trimmed.startsWith("-");
  const body = negative ? trimmed.slice(1) : trimmed;
  const normalized = body.includes(",") ? body.replace(/\./g, "").replace(",", ".") : body;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  const rounded = Math.round(value * 100) / 100;
  return negative ? -rounded : rounded;
}

export function formatDay(at: string): string {
  return format(parseISO(at), "d MMM", { locale: ptBR });
}

export function formatLong(at: string): string {
  return format(parseISO(at), "d 'de' MMMM", { locale: ptBR });
}

export function labelOf(list: Array<{ id: string; name: string }>, id: string): string {
  return list.find((item) => item.id === id)?.name ?? "—";
}

export function matchRule(rules: Rule[], serviceId: string, payerId: string, methodId: string): Rule | null {
  return rules.find((rule) => rule.serviceId === serviceId && rule.payerId === payerId && rule.methodId === methodId) ?? null;
}

export function categoryForService(serviceId: string, categories: Category[]): string {
  const known: Record<string, string> = { consulta: "consultas", usg: "exames", prenatal: "procedimentos" };
  const preferred = known[serviceId];
  if (preferred && categories.some((item) => item.id === preferred)) return preferred;
  return categories.find((item) => item.direction === "in")?.id ?? "";
}

export function compareMov(a: Movement, b: Movement): number {
  if (a.at !== b.at) return a.at < b.at ? 1 : -1;
  if (a.time !== b.time) return a.time < b.time ? 1 : -1;
  return a.id < b.id ? 1 : -1;
}

export function sorted(list: Movement[]): Movement[] {
  return [...list].sort(compareMov);
}

export function periodMovements(list: Movement[], period: Period): Movement[] {
  const range = periodRange(period);
  return list.filter((item) => item.at >= range.start && item.at <= range.end);
}

export function yearMovements(list: Movement[]): Movement[] {
  return list.filter((item) => item.at >= YEAR_START && item.at <= TODAY);
}

export type Fiscal = {
  entradas: number;
  despesas: number;
  lucro: number;
  retiradas: number;
  aposRetiradas: number;
};

export function fiscalOf(list: Movement[]): Fiscal {
  let entradas = 0;
  let despesas = 0;
  let retiradas = 0;
  for (const item of list) {
    if (item.nature === "transferencia") continue;
    if (item.direction === "in") {
      entradas += item.amount;
      despesas += item.fee || 0;
    } else if (item.nature === "retirada") retiradas += item.amount;
    else despesas += item.amount;
  }
  const lucro = Math.round((entradas - despesas) * 100) / 100;
  const taken = Math.round(retiradas * 100) / 100;
  return {
    entradas: Math.round(entradas * 100) / 100,
    despesas: Math.round(despesas * 100) / 100,
    lucro,
    retiradas: taken,
    aposRetiradas: Math.round((lucro - taken) * 100) / 100,
  };
}

export function accountBalance(accountId: string, list: Movement[], accounts: Account[], until = "9999-12-31"): number {
  const opening = accounts.find((account) => account.id === accountId)?.opening ?? 0;
  return list.reduce((sum, item) => {
    if (item.at > until) return sum;
    if (item.nature === "transferencia") {
      if (item.accountId === accountId) return sum - item.amount;
      if (item.counterAccountId === accountId) return sum + item.amount;
      return sum;
    }
    if (item.accountId !== accountId) return sum;
    if (item.direction === "in") {
      if (!item.settledAt || item.settledAt > until) return sum;
      return sum + item.amount - (item.fee || 0);
    }
    return sum - item.amount;
  }, opening);
}

export function consolidated(list: Movement[], accounts: Account[]): number {
  return accounts.reduce((sum, account) => sum + accountBalance(account.id, list, accounts), 0);
}

export type Slice = { id: string; name: string; value: number };

export function groupSum(
  list: Movement[],
  direction: Direction,
  key: "categoryId" | "centerId" | "accountId" | "partnerId" | "methodId",
  nameFor: (id: string) => string,
  nature?: Nature,
): Slice[] {
  const map = new Map<string, number>();
  for (const item of list) {
    if (item.nature === "transferencia") continue;
    if (item.direction !== direction) continue;
    if (nature && item.nature !== nature) continue;
    if (!nature && direction === "out" && item.nature === "retirada") continue;
    map.set(item[key], (map.get(item[key]) ?? 0) + item.amount);
  }
  return [...map.entries()]
    .map(([id, value]) => ({ id, name: nameFor(id), value }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
}

export type ChartRow = { label: string; entradas: number; saidas: number };

function daysIn(ym: string): number {
  const [year, month] = ym.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

function daySeries(ym: string, list: Movement[], floor: number): ChartRow[] {
  let last = floor;
  for (const item of list) {
    if (!item.at.startsWith(ym)) continue;
    const day = Number(item.at.slice(8, 10));
    if (day > last) last = day;
  }
  const rows: ChartRow[] = [];
  for (let day = 1; day <= last; day += 1) {
    const at = `${ym}-${String(day).padStart(2, "0")}`;
    const bucket = fiscalOf(list.filter((item) => item.at === at));
    rows.push({ label: String(day), entradas: bucket.entradas, saidas: bucket.despesas });
  }
  return rows;
}

export function monthSeries(list: Movement[]): Array<ChartRow & { lucro: number }> {
  const months = new Map<string, Movement[]>();
  for (const item of list) {
    const key = item.at.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(key)) continue;
    const bucket = months.get(key) ?? [];
    bucket.push(item);
    months.set(key, bucket);
  }
  return [...months.keys()].sort().map((key) => {
    const flow = fiscalOf(months.get(key) ?? []);
    const [year, month] = key.split("-").map(Number);
    const label = new Date(year, month - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    return { label: `${label}/${String(year).slice(2)}`, entradas: flow.entradas, saidas: flow.despesas, lucro: flow.aposRetiradas };
  });
}

export function balanceSeries(list: Movement[], accounts: Account[]): Array<{ label: string; saldo: number }> {
  const dates = [...new Set(list.map((item) => item.at))].filter((at) => /^\d{4}-\d{2}-\d{2}$/.test(at)).sort();
  return dates.map((at) => ({
    label: formatDay(at),
    saldo: accounts.reduce((sum, account) => sum + accountBalance(account.id, list, accounts, at), 0),
  }));
}

export function chartSeries(list: Movement[], period: Period): ChartRow[] {
  const range = periodRange(period);
  const inside = list.filter((item) => item.at >= range.start && item.at <= range.end);
  if (period === "mes" || period === "anterior") return daySeries(range.start.slice(0, 7), inside, 1);
  return monthSeries(inside);
}

export function billAmount(bill: Bill, _ym: string): number {
  return bill.amount;
}

export type ScheduledBill = Bill & { at: string; amount: number; launchedId: string | null };

export function scheduledBills(list: Movement[], bills: Bill[], ym: string): ScheduledBill[] {
  const limit = daysIn(ym);
  return bills
    .filter((bill) => bill.day >= 1 && bill.day <= limit)
    .map((bill) => {
      const at = `${ym}-${String(bill.day).padStart(2, "0")}`;
      const found = list.find((item) => item.billId === bill.id && item.at.startsWith(ym));
      return { ...bill, at, amount: billAmount(bill, ym), launchedId: found?.id ?? null };
    });
}

export function billsMonth(period: Period): string | null {
  if (period !== "mes" && period !== "anterior") return null;
  return periodRange(period).start.slice(0, 7);
}

export function cashPending(list: Movement[]): Movement[] {
  return sorted(list.filter((item) => item.direction === "in" && item.methodId === "dinheiro" && item.nf === "pendente"));
}

export function canExport(role: Role): boolean {
  return role !== "secretaria";
}

export function canOpen(role: Role, path: string): boolean {
  if (role === "admin") return true;
  if (path === "/ajustes" || path === "/cadastros/usuarios") return false;
  if (role === "gestor") return true;
  if (path.startsWith("/cadastros")) return false;
  return !["/lucro", "/relatorios", "/auditoria", "/servicos"].includes(path);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function stockQty(itemId: string, moves: StockMove[]): number {
  return moves.reduce((sum, move) => (move.itemId === itemId ? sum + move.qty : sum), 0);
}

export type PartnerDraw = { id: string; name: string; share: number; quota: number; taken: number; gap: number };

export function partnerDraws(list: Movement[], partners: Partner[], lucro: number): PartnerDraw[] {
  return partners.map((partner) => {
    const taken = list
      .filter((item) => item.nature === "retirada" && item.partnerId === partner.id)
      .reduce((sum, item) => sum + item.amount, 0);
    const quota = Math.round(lucro * (partner.share / 100) * 100) / 100;
    return {
      id: partner.id,
      name: partner.name,
      share: partner.share,
      quota,
      taken: Math.round(taken * 100) / 100,
      gap: Math.round((quota - taken) * 100) / 100,
    };
  });
}

function blankMove(partial: Omit<Movement, "nature" | "partnerId" | "counterAccountId" | "serviceId" | "payerId" | "nf" | "billId" | "subcategoryId" | "supplierId" | "receiptName" | "fee" | "settleAt" | "settledAt" | "billed" | "nfNumber" | "batchId" | "patientId" | "budgetId" | "sessionId"> & Partial<Movement>): Movement {
  return {
    nature: "operacao",
    partnerId: "",
    counterAccountId: "",
    serviceId: "",
    payerId: "",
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
    nf: "nao",
    billId: "",
    ...partial,
  };
}

function buildSeed(): Movement[] {
  const list: Movement[] = [];
  for (const ym of MONTHS) {
    const [year, month] = ym.split("-").map(Number);
    const last = daysIn(ym);
    for (let day = 1; day <= last; day += 1) {
      if (ym === "2026-12" && day > 9) continue;
      const at = `${ym}-${String(day).padStart(2, "0")}`;
      const week = new Date(year, month - 1, day).getDay();
      if (week !== 0 && week !== 6) {
        for (let slot = 0; slot < 6; slot += 1) {
          const visit = rotation[(day + slot) % rotation.length];
          const rule = matchRule(seedRules, visit.serviceId, visit.payerId, visit.methodId);
          if (!rule) continue;
          const nf: NfStatus = visit.methodId === "dinheiro" ? (day % 2 === 0 ? "emitida" : "pendente") : "emitida";
          list.push(
            blankMove({
              id: `in-${at}-${slot}`,
              at,
              time: times[slot] ?? "08:00",
              direction: "in",
              amount: rule.amount,
              categoryId: categoryForService(visit.serviceId, seedCategories),
              methodId: visit.methodId,
              accountId: rule.accountId,
              centerId: "clinica",
              description: `${labelOf(seedServices, visit.serviceId)} · ${labelOf(seedPayers, visit.payerId)}`,
              party: parties[(day * 3 + slot) % parties.length] ?? "Paciente",
              serviceId: visit.serviceId,
              payerId: visit.payerId,
              nf,
            }),
          );
        }
      }
      for (const bill of seedBills) {
        if (bill.day !== day) continue;
        list.push(
          blankMove({
            id: `out-${at}-${bill.id}`,
            at,
            time: "09:00",
            direction: "out",
            amount: billAmount(bill, ym),
            categoryId: bill.categoryId,
            methodId: bill.methodId,
            accountId: bill.accountId,
            centerId: bill.centerId,
            description: bill.description,
            party: bill.party,
            billId: bill.id,
          }),
        );
      }
    }
  }
  const operational = fiscalOf(list);
  const overflow = Math.max(8000, Math.round(operational.lucro * 0.35));
  const totalDraw = Math.round((Math.max(operational.lucro, 0) + overflow) * 100) / 100;
  const slices = [
    { ym: "2026-10", at: "2026-10-08" },
    { ym: "2026-11", at: "2026-11-08" },
    { ym: "2026-12", at: "2026-12-08" },
  ];
  slices.forEach((slice, index) => {
    const portion = index === slices.length - 1 ? totalDraw - Math.round((totalDraw / 3) * 100) / 100 * (slices.length - 1) : Math.round((totalDraw / 3) * 100) / 100;
    for (const partner of seedPartners) {
      const amount = Math.round(portion * (partner.share / 100) * 100) / 100;
      list.push(
        blankMove({
          id: `ret-${slice.ym}-${partner.id}`,
          at: slice.at,
          time: "16:00",
          direction: "out",
          nature: "retirada",
          amount,
          categoryId: "distribuicao",
          methodId: "pix",
          accountId: "bb",
          centerId: "adm",
          description: "Retirada de lucros",
          party: partner.name,
          partnerId: partner.id,
        }),
      );
    }
  });
  list.push(
    blankMove({
      id: "tr-caixa-2026-12-09",
      at: "2026-12-09",
      time: "11:10",
      direction: "out",
      nature: "transferencia",
      amount: 800,
      categoryId: "",
      methodId: "transferencia",
      accountId: "bb",
      counterAccountId: "cx",
      centerId: "clinica",
      description: "Reforço do caixa da sala",
      party: "",
    }),
  );
  return list;
}

export const seedMovements: Movement[] = [];

export const seedAudit: AuditEvent[] = [];

export const seedStockMoves: StockMove[] = [];
