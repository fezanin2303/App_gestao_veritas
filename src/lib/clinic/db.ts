import initSqlJs, { type Database } from "sql.js";
import schema from "@/lib/clinic/schema.sql?raw";
import { defaultColumns } from "@/lib/finance/data";
import type { FinanceState } from "@/lib/finance/store";

export const CLINIC_DB_NAME = "fluxo-consultorio";

const STORE = "sqlite";
const KEY = "arquivo";

type Row = Record<string, string | number | null>;

let database: Database | null = null;
let deviceId = "";
const seen = new Map<string, string>();
let timer = 0;
let dirty = false;
let ready = false;

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function rows(sql: string): Row[] {
  if (!database) return [];
  const result = database.exec(sql);
  const table = result[0];
  if (!table) return [];
  return table.values.map((value) => Object.fromEntries(table.columns.map((column, index) => [column, value[index] as string | number | null])));
}

function config(chave: string): string {
  return text(rows(`select valor from configuracoes where chave = '${chave.replaceAll("'", "''")}' and deleted_at is null`)[0]?.valor);
}

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(CLINIC_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readBytes(): Promise<Uint8Array | null> {
  const idb = await openIndexedDb();
  return new Promise((resolve, reject) => {
    const request = idb.transaction(STORE).objectStore(STORE).get(KEY);
    request.onsuccess = () => resolve(request.result ? new Uint8Array(request.result as ArrayBuffer) : null);
    request.onerror = () => reject(request.error);
  });
}

async function writeBytes(bytes: Uint8Array): Promise<void> {
  const idb = await openIndexedDb();
  await new Promise<void>((resolve, reject) => {
    const request = idb.transaction(STORE, "readwrite").objectStore(STORE).put(bytes, KEY);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function signature(body: Row): string {
  return JSON.stringify(Object.keys(body).sort().map((key) => [key, body[key]]));
}

function remember(table: string, codigo: string, body: Row) {
  seen.set(`${table}:${codigo}`, signature(body));
}

function put(table: string, codigo: string, body: Row) {
  if (!database) return;
  const key = `${table}:${codigo}`;
  if (seen.get(key) === signature(body)) return;
  seen.set(key, signature(body));
  dirty = true;
  const now = new Date().toISOString();
  const record: Row = { ...body, updated_at: now, device_id: deviceId, sync_status: "pending", deleted_at: null };
  const columns = Object.keys(record);
  database.run(
    `insert into ${table} (${columns.join(", ")}) values (${columns.map(() => "?").join(", ")})
     on conflict(${table === "configuracoes" ? "chave" : "codigo"}) do update set ${columns
       .filter((column) => column !== "codigo" && column !== "chave")
       .map((column) => `${column} = excluded.${column}`)
       .join(", ")}`,
    columns.map((column) => record[column]),
  );
}

function retire(table: string, live: string[]) {
  if (!database) return;
  const alive = new Set(live);
  for (const key of [...seen.keys()]) {
    if (!key.startsWith(`${table}:`)) continue;
    const codigo = key.slice(table.length + 1);
    if (alive.has(codigo)) continue;
    database.run(`update ${table} set deleted_at = ?, sync_status = 'pending', device_id = ? where ${table === "configuracoes" ? "chave" : "codigo"} = ?`, [
      new Date().toISOString(),
      deviceId,
      codigo,
    ]);
    seen.delete(key);
    dirty = true;
  }
}

function snapshot(state: FinanceState) {
  for (const item of state.accounts) put("contas", item.id, { codigo: item.id, nome: item.name, detalhe: item.detail, saldo_inicial: item.opening });
  retire("contas", state.accounts.map((item) => item.id));
  for (const item of state.categories) put("categorias", item.id, { codigo: item.id, nome: item.name, grupo: item.group, direcao: item.direction });
  retire("categorias", state.categories.map((item) => item.id));
  const catalogs = [
    ...state.services.map((item) => ({ ...item, grupo: "servico" })),
    ...state.centers.map((item) => ({ ...item, grupo: "centro" })),
    ...state.suppliers.map((item) => ({ ...item, grupo: "fornecedor" })),
    ...state.subcategories.map((item) => ({ ...item, grupo: "subcategoria" })),
  ];
  for (const item of catalogs) put("cadastros", item.id, { codigo: item.id, grupo: item.grupo, valor: item.name, pai: "categoryId" in item && typeof item.categoryId === "string" ? item.categoryId : "" });
  retire("cadastros", catalogs.map((item) => item.id));
  for (const item of state.payers) {
    put("convenios", item.id, { codigo: item.id, nome: item.name, conta: item.accountId, forma: item.methodId, prazo: item.receiveDays });
  }
  retire("convenios", state.payers.map((item) => item.id));
  for (const item of state.methods) {
    put("formas", item.id, {
      codigo: item.id,
      nome: item.name,
      conta: item.accountId,
      conciliacao: item.reconcileRate,
      maquina: item.machineRate,
      prazo: item.receiveDays,
      antecipa: item.anticipation ? 1 : 0,
      taxa_antecipa: item.anticipationRate,
    });
  }
  retire("formas", state.methods.map((item) => item.id));
  for (const item of state.partners) put("socios", item.id, { codigo: item.id, nome: item.name, cota: item.share });
  retire("socios", state.partners.map((item) => item.id));
  for (const item of state.rules) put("regras", item.id, { codigo: item.id, servico: item.serviceId, convenio: item.payerId, forma: item.methodId, conta: item.accountId, valor: item.amount });
  retire("regras", state.rules.map((item) => item.id));
  for (const item of state.bills) {
    put("recorrentes", item.id, {
      codigo: item.id,
      dia: item.day,
      valor: item.amount,
      categoria: item.categoryId,
      forma: item.methodId,
      conta: item.accountId,
      centro: item.centerId,
      descricao: item.description,
      parte: item.party,
      varia: item.vary ? 1 : 0,
    });
  }
  retire("recorrentes", state.bills.map((item) => item.id));
  for (const item of state.movements) {
    put("lancamentos", item.id, {
      codigo: item.id,
      data: item.at,
      hora: item.time,
      direcao: item.direction,
      natureza: item.nature,
      valor: item.amount,
      categoria: item.categoryId,
      forma: item.methodId,
      conta: item.accountId,
      conta_destino: item.counterAccountId,
      centro: item.centerId,
      descricao: item.description,
      parte: item.party,
      servico: item.serviceId,
      convenio: item.payerId,
      socio: item.partnerId,
      nf: item.nf,
      recorrente: item.billId,
      subcategoria: item.subcategoryId,
      fornecedor: item.supplierId,
      comprovante: item.receiptName,
      taxa: item.fee || 0,
      previsao: item.settleAt || "",
      recebido: item.settledAt || "",
      cobrado: item.billed || 0,
      nf_numero: item.nfNumber || "",
      lote: item.batchId || "",
      paciente: item.patientId || "",
      orcamento: item.budgetId || "",
      sessao: item.sessionId || "",
    });
  }
  retire("lancamentos", state.movements.map((item) => item.id));
  for (const [codigo, conteudo] of Object.entries(state.receipts)) {
    const nome = state.movements.find((item) => item.id === codigo)?.receiptName ?? "";
    put("comprovantes", codigo, { codigo, nome, conteudo });
  }
  retire("comprovantes", Object.keys(state.receipts));
  for (const item of state.items) put("estoque", item.id, { codigo: item.id, nome: item.name, grupo: item.group, unidade: item.unit, minimo: item.minQty, custo: item.cost, lote: item.lot || "", validade: item.expires || "" });
  retire("estoque", state.items.map((item) => item.id));
  for (const item of state.stockMoves) put("estoque_mov", item.id, { codigo: item.id, data: item.at, item: item.itemId, quantidade: item.qty, nota: item.note, movimento: item.movementId || "" });
  retire("estoque_mov", state.stockMoves.map((item) => item.id));
  for (const item of state.audit) put("auditoria", item.id, { codigo: item.id, quando: item.at, papel: item.role, texto: item.text });
  retire("auditoria", state.audit.map((item) => item.id));
  put("configuracoes", "papel", { chave: "papel", valor: state.role });
  put("configuracoes", "periodo", { chave: "periodo", valor: state.period });
  put("configuracoes", "tour", { chave: "tour", valor: state.tourHidden ? "1" : "0" });
  put("configuracoes", "iniciado", { chave: "iniciado", valor: "1" });
  put("configuracoes", "clinica", {
    chave: "clinica",
    valor: JSON.stringify({
      patients: state.patients,
      columns: state.columns,
      budgets: state.budgets,
      batches: state.batches,
      users: state.users,
      sessionUserId: state.sessionUserId,
      closedThrough: state.closedThrough,
      recipes: state.recipes,
      sessions: state.sessions,
    }),
  });
}

function absorb(table: string, codigoColumn = "codigo") {
  for (const row of rows(`select * from ${table} where deleted_at is null`)) {
    const codigo = text(row[codigoColumn]);
    const body = { ...row };
    delete body.updated_at;
    delete body.device_id;
    delete body.sync_status;
    delete body.deleted_at;
    remember(table, codigo, body);
  }
}

let opening: Promise<Partial<FinanceState> | null> | null = null;

export function loadClinic(): Promise<Partial<FinanceState> | null> {
  opening ??= openClinic();
  return opening;
}

async function openClinic(): Promise<Partial<FinanceState> | null> {
  const SQL = await initSqlJs({ locateFile: () => "/sql-wasm/sql-wasm.wasm" });
  const bytes = await readBytes();
  database = bytes ? new SQL.Database(bytes) : new SQL.Database();
  database.run(schema);
  for (const [column, definition] of [
    ["subcategoria", "text not null default ''"],
    ["fornecedor", "text not null default ''"],
    ["comprovante", "text not null default ''"],
    ["taxa", "real not null default 0"],
    ["previsao", "text not null default ''"],
    ["recebido", "text not null default ''"],
    ["cobrado", "real not null default 0"],
    ["nf_numero", "text not null default ''"],
    ["lote", "text not null default ''"],
    ["paciente", "text not null default ''"],
    ["orcamento", "text not null default ''"],
    ["sessao", "text not null default ''"],
  ] as const) {
    const names = rows("pragma table_info(lancamentos)").map((row) => text(row.name));
    if (!names.includes(column)) database.run(`alter table lancamentos add column ${column} ${definition}`);
  }
  for (const [table, column, definition] of [
    ["cadastros", "pai", "text not null default ''"],
    ["estoque", "lote", "text not null default ''"],
    ["estoque", "validade", "text not null default ''"],
    ["estoque_mov", "movimento", "text not null default ''"],
  ] as const) {
    const names = rows(`pragma table_info(${table})`).map((row) => text(row.name));
    if (!names.includes(column)) database.run(`alter table ${table} add column ${column} ${definition}`);
  }
  if (config("geracao") !== "vazio-1") {
    database = new SQL.Database();
    database.run(schema);
  }
  deviceId = config("device_id");
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    put("configuracoes", "device_id", { chave: "device_id", valor: deviceId });
  }
  put("configuracoes", "geracao", { chave: "geracao", valor: "vazio-1" });
  if (config("iniciado") !== "1") return null;
  for (const table of ["contas", "categorias", "cadastros", "convenios", "formas", "socios", "regras", "recorrentes", "lancamentos", "comprovantes", "estoque", "estoque_mov", "auditoria"]) absorb(table);
  absorb("configuracoes", "chave");
  const catalogs = rows("select * from cadastros where deleted_at is null");
  const named = (grupo: string) => catalogs.filter((item) => item.grupo === grupo).map((item) => ({ id: text(item.codigo), name: text(item.valor) }));
  const clinic = (() => {
    try {
      return JSON.parse(config("clinica") || "{}") as Partial<FinanceState>;
    } catch {
      return {} as Partial<FinanceState>;
    }
  })();
  return {
    role: (config("papel") || "gestor") as FinanceState["role"],
    period: (config("periodo") || "tudo") as FinanceState["period"],
    tourHidden: config("tour") === "1",
    accounts: rows("select * from contas where deleted_at is null").map((item) => ({ id: text(item.codigo), name: text(item.nome), detail: text(item.detalhe), opening: Number(item.saldo_inicial) || 0 })),
    categories: rows("select * from categorias where deleted_at is null").map((item) => ({
      id: text(item.codigo),
      name: text(item.nome),
      group: text(item.grupo),
      direction: text(item.direcao) === "in" ? "in" : "out",
    })),
    services: named("servico"),
    payers: (rows("select * from convenios where deleted_at is null").length
      ? rows("select * from convenios where deleted_at is null")
      : catalogs.filter((item) => item.grupo === "convenio")
    ).map((item) => ({
      id: text(item.codigo),
      name: text(item.nome || item.valor),
      accountId: text(item.conta),
      methodId: text(item.forma),
      receiveDays: Number(item.prazo) || 0,
    })),
    methods: (rows("select * from formas where deleted_at is null").length
      ? rows("select * from formas where deleted_at is null")
      : catalogs.filter((item) => item.grupo === "forma")
    ).map((item) => ({
      id: text(item.codigo),
      name: text(item.nome || item.valor),
      accountId: text(item.conta),
      reconcileRate: Number(item.conciliacao) || 0,
      machineRate: Number(item.maquina) || 0,
      receiveDays: Number(item.prazo) || 0,
      anticipation: Number(item.antecipa) === 1,
      anticipationRate: Number(item.taxa_antecipa) || 0,
    })),
    centers: named("centro"),
    suppliers: named("fornecedor"),
    subcategories: catalogs
      .filter((item) => item.grupo === "subcategoria")
      .map((item) => ({ id: text(item.codigo), name: text(item.valor), categoryId: text(item.pai) })),
    partners: rows("select * from socios where deleted_at is null").map((item) => ({ id: text(item.codigo), name: text(item.nome), share: Number(item.cota) || 0 })),
    rules: rows("select * from regras where deleted_at is null").map((item) => ({
      id: text(item.codigo),
      serviceId: text(item.servico),
      payerId: text(item.convenio),
      methodId: text(item.forma),
      accountId: text(item.conta),
      amount: Number(item.valor) || 0,
    })),
    bills: rows("select * from recorrentes where deleted_at is null").map((item) => ({
      id: text(item.codigo),
      day: Number(item.dia) || 1,
      amount: Number(item.valor) || 0,
      categoryId: text(item.categoria),
      methodId: text(item.forma),
      accountId: text(item.conta),
      centerId: text(item.centro),
      description: text(item.descricao),
      party: text(item.parte),
      vary: Number(item.varia) === 1,
    })),
    movements: rows("select * from lancamentos where deleted_at is null").map((item) => ({
      id: text(item.codigo),
      at: text(item.data),
      time: text(item.hora),
      direction: text(item.direcao) === "in" ? "in" : "out",
      nature: text(item.natureza) === "retirada" || text(item.natureza) === "transferencia" ? (text(item.natureza) as "retirada" | "transferencia") : "operacao",
      amount: Number(item.valor) || 0,
      categoryId: text(item.categoria),
      methodId: text(item.forma),
      accountId: text(item.conta),
      counterAccountId: text(item.conta_destino),
      centerId: text(item.centro),
      description: text(item.descricao),
      party: text(item.parte),
      serviceId: text(item.servico),
      payerId: text(item.convenio),
      partnerId: text(item.socio),
      nf: text(item.nf) === "emitida" || text(item.nf) === "pendente" ? (text(item.nf) as "emitida" | "pendente") : "nao",
      billId: text(item.recorrente),
      subcategoryId: text(item.subcategoria),
      supplierId: text(item.fornecedor),
      receiptName: text(item.comprovante),
      fee: Number(item.taxa) || 0,
      settleAt: text(item.previsao),
      settledAt: text(item.recebido) || (text(item.previsao) ? "" : text(item.data)),
      billed: Number(item.cobrado) || 0,
      nfNumber: text(item.nf_numero),
      batchId: text(item.lote),
      patientId: text(item.paciente),
      budgetId: text(item.orcamento),
      sessionId: text(item.sessao),
    })),
    receipts: Object.fromEntries(rows("select codigo, conteudo from comprovantes where deleted_at is null").map((item) => [text(item.codigo), text(item.conteudo)])),
    items: rows("select * from estoque where deleted_at is null").map((item) => ({
      id: text(item.codigo),
      name: text(item.nome),
      group: text(item.grupo),
      unit: text(item.unidade),
      minQty: Number(item.minimo) || 0,
      cost: Number(item.custo) || 0,
      lot: text(item.lote),
      expires: text(item.validade),
    })),
    stockMoves: rows("select * from estoque_mov where deleted_at is null").map((item) => ({
      id: text(item.codigo),
      at: text(item.data),
      itemId: text(item.item),
      qty: Number(item.quantidade) || 0,
      note: text(item.nota),
      movementId: text(item.movimento),
    })),
    audit: rows("select * from auditoria where deleted_at is null order by quando desc").map((item) => ({
      id: text(item.codigo),
      at: text(item.quando),
      role: (text(item.papel) || "gestor") as FinanceState["role"],
      text: text(item.texto),
    })),
    patients: clinic.patients ?? [],
    columns: clinic.columns?.length ? clinic.columns : defaultColumns,
    budgets: clinic.budgets ?? [],
    batches: clinic.batches ?? [],
    users: clinic.users ?? [],
    sessionUserId: clinic.sessionUserId ?? "",
    closedThrough: clinic.closedThrough ?? "",
    recipes: clinic.recipes ?? [],
    sessions: clinic.sessions ?? [],
  };
}

export async function flushClinic(state: FinanceState) {
  if (!database) return;
  snapshot(state);
  if (!dirty) return;
  dirty = false;
  await writeBytes(database.export());
}

export function startClinicPersistence(read: () => FinanceState, subscribe: (listener: () => void) => () => void) {
  ready = true;
  const save = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      void flushClinic(read());
    }, 200);
  };
  save();
  return subscribe(save);
}

export function clinicIsOpen(): boolean {
  return ready && database != null;
}

const MIRROR_TABLES: Array<[string, string]> = [
  ["contas", "codigo"],
  ["categorias", "codigo"],
  ["cadastros", "codigo"],
  ["convenios", "codigo"],
  ["formas", "codigo"],
  ["socios", "codigo"],
  ["regras", "codigo"],
  ["recorrentes", "codigo"],
  ["lancamentos", "codigo"],
  ["comprovantes", "codigo"],
  ["estoque", "codigo"],
  ["estoque_mov", "codigo"],
  ["auditoria", "codigo"],
  ["configuracoes", "chave"],
];

export type MirrorBatch = { table: string; key: string; rows: Row[] };

export function pendingMirror(): MirrorBatch[] {
  if (!database) return [];
  return MIRROR_TABLES.map(([table, key]) => ({
    table,
    key,
    rows: rows(`select * from ${table} where sync_status = 'pending'`),
  })).filter((batch) => batch.rows.length > 0);
}

export async function markMirrored(table: string, key: string, ids: string[]) {
  if (!database || ids.length === 0) return;
  for (const id of ids) database.run(`update ${table} set sync_status = 'synced' where ${key} = ?`, [id]);
  await writeBytes(database.export());
}
