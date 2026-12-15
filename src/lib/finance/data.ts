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
};
export type StockMove = {
  id: string;
  at: string;
  itemId: string;
  qty: number;
  note: string;
};

export type AuditEvent = { id: string; at: string; role: Role; text: string };

export const TODAY = "2026-12-10";
export const YEAR_START = "2026-01-01";

export const ROLE_LABEL: Record<Role, string> = {
  secretaria: "Secretária",
  gestor: "Gestor",
  admin: "Admin",
};

export const seedAccounts: Account[] = [];
export const seedCategories: Category[] = [];
export const seedServices: Named[] = [];
export const seedPayers: Named[] = [];
export const seedMethods: Named[] = [];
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
  { id: "mes", label: "Dezembro" },
  { id: "anterior", label: "Novembro" },
  { id: "tri", label: "Trimestre" },
  { id: "tudo", label: "Ano" },
];

export function periodRange(period: Period): { start: string; end: string; label: string } {
  if (period === "mes") return { start: "2026-12-01", end: "2026-12-31", label: "Dezembro 2026" };
  if (period === "anterior") return { start: "2026-11-01", end: "2026-11-30", label: "Novembro 2026" };
  if (period === "tri") return { start: "2026-10-01", end: "2026-12-31", label: "Outubro a dezembro" };
  return { start: YEAR_START, end: "2026-12-31", label: "Ano 2026" };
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
    if (item.direction === "in") entradas += item.amount;
    else if (item.nature === "retirada") retiradas += item.amount;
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
    return sum + (item.direction === "in" ? item.amount : -item.amount);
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
  if (period === "mes" || period === "anterior") {
    const months = [...new Set(list.map((item) => item.at.slice(0, 7)))].filter((key) => /^\d{4}-\d{2}$/.test(key)).sort();
    const ym = period === "anterior" ? months.at(-2) : months.at(-1);
    return ym ? daySeries(ym, list, 1) : [];
  }
  return monthSeries(list);
}

export function billAmount(bill: Bill, ym: string): number {
  if (!bill.vary) return bill.amount;
  const bump = ym === "2026-10" ? -48 : ym === "2026-12" ? 36 : 0;
  return Math.round((bill.amount + bump) * 100) / 100;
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
  if (period === "mes") return "2026-12";
  if (period === "anterior") return "2026-11";
  return null;
}

export function cashPending(list: Movement[]): Movement[] {
  return sorted(list.filter((item) => item.direction === "in" && item.methodId === "dinheiro" && item.nf === "pendente"));
}

export function canExport(role: Role): boolean {
  return role !== "secretaria";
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

function blankMove(partial: Omit<Movement, "nature" | "partnerId" | "counterAccountId" | "serviceId" | "payerId" | "nf" | "billId"> & Partial<Movement>): Movement {
  return {
    nature: "operacao",
    partnerId: "",
    counterAccountId: "",
    serviceId: "",
    payerId: "",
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
