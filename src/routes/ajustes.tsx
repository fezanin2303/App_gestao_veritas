import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { APP_VERSION, versionBehind, type ReleaseManifest } from "@/lib/finance/release";
import { baixarCopia, instalarAtualizacao } from "@/lib/finance/atualizar";
import { CLINIC_DB_NAME } from "@/lib/clinic/db";
import { CLOUD, loadSession, mirrorCloud, probeCloud, signInCloud, signOutCloud, type CloudProbe } from "@/lib/clinic/nuvem";
import { ROLE_LABEL, canExport, labelOf, money, type Role } from "@/lib/finance/data";
import { useFinance, type BackupPayload, type EditorKind } from "@/lib/finance/store";

export const Route = createFileRoute("/ajustes")({ component: Ajustes });

function Ajustes() {
  const role = useFinance((state) => state.role);
  const setRole = useFinance((state) => state.setRole);
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const methods = useFinance((state) => state.methods);
  const payers = useFinance((state) => state.payers);
  const rules = useFinance((state) => state.rules);
  const centers = useFinance((state) => state.centers);
  const suppliers = useFinance((state) => state.suppliers);
  const subcategories = useFinance((state) => state.subcategories);
  const partners = useFinance((state) => state.partners);
  const bills = useFinance((state) => state.bills);
  const stockMoves = useFinance((state) => state.stockMoves);
  const loadBackup = useFinance((state) => state.loadBackup);
  const openEditor = useFinance((state) => state.openEditor);
  const [release, setRelease] = useState<ReleaseManifest | null>(null);
  const [checking, setChecking] = useState(false);
  const [tab, setTab] = useState<Tab>("contas");

  async function checkUpdate() {
    setChecking(true);
    try {
      const response = await fetch("/api/latest", { cache: "no-store" });
      const manifest = (await response.json()) as ReleaseManifest;
      if (manifest.ok === false || !manifest.version) {
        toast.error("Não foi possível ler a última tag no GitHub.");
        setRelease(null);
        return;
      }
      setRelease(manifest);
      toast.success(versionBehind(APP_VERSION, manifest.version) ? `A tag ${manifest.version} está no GitHub.` : "Esta instalação já está na última tag.");
    } catch {
      toast.error("Não foi possível ler o manifesto de atualização.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <Shell>
      <section className="rounded-2xl border border-line bg-panel p-5">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map((item) => (
            <button key={item.id} type="button" onClick={() => setTab(item.id)} className={"h-10 shrink-0 rounded-xl px-3 text-sm " + (tab === item.id ? "bg-fg text-white" : "text-fg")}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-4">
          {tab === "contas" ? <Rows title="Contas" onNew={() => openEditor({ kind: "account", id: null })} rows={accounts.map((item) => ({ id: item.id, kind: "account" as EditorKind, cells: [item.name, item.detail, money(item.opening)] }))} heads={["Conta", "Detalhe", "Saldo inicial"]} /> : null}
          {tab === "categorias" ? <Rows title="Categorias" onNew={() => openEditor({ kind: "category", id: null })} rows={categories.map((item) => ({ id: item.id, kind: "category" as EditorKind, cells: [item.group, item.name, item.direction === "in" ? "Entrada" : "Saída"] }))} heads={["Grupo", "Nome", "Direção"]} /> : null}
          {tab === "socios" ? <Rows title="Sócios" onNew={() => openEditor({ kind: "partner", id: null })} rows={partners.map((item) => ({ id: item.id, kind: "partner" as EditorKind, cells: [item.name, `${item.share}%`] }))} heads={["Nome", "Cota"]} /> : null}
          {tab === "formas" ? (
            <Rows
              title="Formas de pagamento"
              onNew={() => openEditor({ kind: "method", id: null })}
              rows={methods.map((item) => ({
                id: item.id,
                kind: "method" as EditorKind,
                cells: [
                  item.name,
                  labelOf(accounts, item.accountId),
                  `${item.machineRate}%`,
                  `${item.reconcileRate}%`,
                  `${item.receiveDays} dias`,
                  item.anticipation ? `${item.anticipationRate}%` : "Não",
                ],
              }))}
              heads={["Forma", "Conta", "Máquina", "Conciliação", "Prazo", "Antecipa"]}
            />
          ) : null}
          {tab === "convenios" ? (
            <Rows
              title="Planos de saúde"
              onNew={() => openEditor({ kind: "payer", id: null })}
              rows={payers.map((item) => ({
                id: item.id,
                kind: "payer" as EditorKind,
                cells: [item.name, labelOf(accounts, item.accountId), labelOf(methods, item.methodId), `${item.receiveDays} dias`, `${rules.filter((rule) => rule.payerId === item.id).length} serviços`],
              }))}
              heads={["Plano", "Conta", "Forma", "Prazo", "Preços"]}
            />
          ) : null}
          {tab === "centros" ? <Rows title="Centros de custo" onNew={() => openEditor({ kind: "center", id: null })} rows={centers.map((item) => ({ id: item.id, kind: "center" as EditorKind, cells: [item.name] }))} heads={["Centro"]} /> : null}
          {tab === "subcategorias" ? <Rows title="Subcategorias" onNew={() => openEditor({ kind: "subcategory", id: null })} rows={subcategories.map((item) => ({ id: item.id, kind: "subcategory" as EditorKind, cells: [labelOf(categories, item.categoryId), item.name] }))} heads={["Categoria", "Subcategoria"]} /> : null}
          {tab === "fornecedores" ? <Rows title="Fornecedores" onNew={() => openEditor({ kind: "supplier", id: null })} rows={suppliers.map((item) => ({ id: item.id, kind: "supplier" as EditorKind, cells: [item.name] }))} heads={["Fornecedor"]} /> : null}
          {tab === "recorrentes" ? <Rows title="Contas recorrentes" onNew={() => openEditor({ kind: "bill", id: null })} rows={bills.map((item) => ({ id: item.id, kind: "bill" as EditorKind, cells: [`Dia ${item.day}`, item.description, money(item.amount)] }))} heads={["Quando", "Descrição", "Valor"]} /> : null}
          {tab === "sistema" ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted">Quem está usando agora: {ROLE_LABEL[role]}. Isso só muda a tela deste computador.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(["secretaria", "gestor", "admin"] as Role[]).map((item) => (
                    <button key={item} type="button" onClick={() => setRole(item)} className={"h-10 rounded-xl px-3 text-sm " + (role === item ? "bg-mint text-white" : "border border-line")}>
                      {ROLE_LABEL[item]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="border-t border-line pt-3">
                <h2 className="text-lg font-semibold text-fg">Instalação</h2>
                <p className="mt-2 max-w-2xl text-sm text-muted">Versão {APP_VERSION}. A atualização olha a última tag do GitHub, não um arquivo local. Se a tag for mais nova, o setup entra em Arquivos de Programas com o programa fechado. O banco {CLINIC_DB_NAME} fica neste computador.</p>
                <button type="button" onClick={() => void checkUpdate()} className="mt-3 h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white" disabled={checking}>
                  {checking ? "Verificando" : "Verificar atualização"}
                </button>
                {release ? (
                  <p className="mt-3 text-sm text-fg">
                    Tag {release.version}
                    {release.portable ? "" : ` · pacote ${release.setup}`}
                    {versionBehind(APP_VERSION, release.version) ? ` · ${release.notes}` : " · em dia"}
                  </p>
                ) : null}
                {release && versionBehind(APP_VERSION, release.version) ? (
                  <button
                    type="button"
                    onClick={() => {
                      baixarCopia();
                      void instalarAtualizacao(release);
                    }}
                    className="mt-3 h-11 rounded-xl border border-line px-4 text-sm font-semibold text-fg"
                  >
                    Instalar {release.version}
                  </button>
                ) : null}
              </div>
              <div className="border-t border-line pt-3">
                <h2 className="text-lg font-semibold text-fg">Cópia da base</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!canExport(role)}
                    onClick={() => {
                      const state = useFinance.getState();
                      const payload: BackupPayload = {
                        accounts: state.accounts,
                        categories: state.categories,
                        services: state.services,
                        payers: state.payers,
                        methods: state.methods,
                        centers: state.centers,
                        suppliers: state.suppliers,
                        subcategories: state.subcategories,
                        partners: state.partners,
                        rules: state.rules,
                        bills: state.bills,
                        movements: state.movements,
                        receipts: state.receipts,
                        items: state.items,
                        stockMoves: state.stockMoves,
                        recipes: state.recipes,
                        patients: state.patients,
                        columns: state.columns,
                        budgets: state.budgets,
                        sessions: state.sessions,
                        batches: state.batches,
                        users: state.users,
                        closedThrough: state.closedThrough,
                      };
                      const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = "fluxo-copia.json";
                      link.click();
                      URL.revokeObjectURL(url);
                      toast.success("Cópia baixada.");
                    }}
                    className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-white disabled:bg-panel-2 disabled:text-muted"
                  >
                    {canExport(role) ? "Baixar cópia" : "Cópia só da gestão"}
                  </button>
                  {role === "admin" ? (
                    <label className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-sm">
                      Restaurar cópia
                      <input
                        type="file"
                        accept="application/json"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            try {
                              const payload = JSON.parse(String(reader.result)) as BackupPayload;
                              const error = loadBackup(payload);
                              if (error) toast.error(error);
                              else toast.success("Base restaurada.");
                            } catch {
                              toast.error("Não consegui ler este arquivo.");
                            }
                          };
                          reader.readAsText(file);
                        }}
                      />
                    </label>
                  ) : (
                    <p className="self-center text-sm text-muted">Restaurar fica com o admin.</p>
                  )}
                </div>
                <p className="mt-3 text-xs text-muted">
                  {movements.length} lançamentos · {stockMoves.length} movimentos de estoque
                </p>
              </div>
              <CloudCard />
            </div>
          ) : null}
        </div>
      </section>
    </Shell>
  );
}

function CloudCard() {
  const [probe, setProbe] = useState<CloudProbe | "">("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sessionEmail, setSessionEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSessionEmail(loadSession()?.email ?? "");
    void probeCloud().then(setProbe);
  }, []);

  const probeText =
    probe === "ok" ? "Tabelas do espelho encontradas." : probe === "sem-tabelas" ? "Projeto ligado, tabelas do espelho ainda não criadas." : probe === "sem-rede" ? "Sem rede para o Supabase." : "Conferindo o projeto…";

  return (
    <div className="rounded-xl border border-line p-4">
      <h2 className="text-xl text-fg">Espelho na nuvem</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Projeto {CLOUD.name}, região Ohio. O caixa de verdade fica neste computador. A nuvem só recebe uma cópia quando alguém entra e manda espelhar. O repositório é {CLOUD.repo.replace("https://github.com/", "")}.
      </p>
      <p className="mt-2 text-sm text-fg">{probeText}</p>
      {sessionEmail ? <p className="mt-2 text-sm text-fg">Sessão de {sessionEmail}</p> : null}
      <div className="mt-4 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
        <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="E-mail do Supabase" autoComplete="username" className="h-11 rounded-xl border border-line bg-ink px-3 text-sm" />
        <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Senha" type="password" autoComplete="current-password" className="h-11 rounded-xl border border-line bg-ink px-3 text-sm" />
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void signInCloud(email.trim(), password).then((error) => {
              setBusy(false);
              if (error) toast.error(error);
              else {
                setPassword("");
                setSessionEmail(loadSession()?.email ?? email);
                toast.success("Entrou no espelho.");
              }
            });
          }}
          className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink disabled:opacity-60"
        >
          Entrar
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void mirrorCloud().then((text) => {
              setBusy(false);
              if (text.startsWith("Nada") || text.includes("espelhado")) toast.success(text);
              else toast.error(text);
            });
          }}
          className="h-11 rounded-xl border border-line px-4 text-sm"
        >
          Espelhar agora
        </button>
        <button
          type="button"
          onClick={() => {
            signOutCloud();
            setSessionEmail("");
            toast.success("Saiu do espelho. O caixa local permanece.");
          }}
          className="h-11 rounded-xl border border-line px-4 text-sm text-muted"
        >
          Sair da nuvem
        </button>
      </div>
    </div>
  );
}

type Tab = "contas" | "categorias" | "subcategorias" | "fornecedores" | "socios" | "formas" | "convenios" | "centros" | "recorrentes" | "sistema";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "contas", label: "Contas" },
  { id: "categorias", label: "Categorias" },
  { id: "subcategorias", label: "Subcategorias" },
  { id: "fornecedores", label: "Fornecedores" },
  { id: "socios", label: "Sócios" },
  { id: "formas", label: "Formas" },
  { id: "convenios", label: "Planos" },
  { id: "centros", label: "Centros" },
  { id: "recorrentes", label: "Recorrentes" },
  { id: "sistema", label: "Sistema" },
];

function Rows({ title, heads, rows, onNew }: { title: string; heads: string[]; rows: Array<{ id: string; kind: EditorKind; cells: string[] }>; onNew: () => void }) {
  const openEditor = useFinance((state) => state.openEditor);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-fg">{title}</h2>
        <button type="button" onClick={onNew} className="h-10 rounded-xl bg-mint px-3 text-sm font-semibold text-white">
          Novo
        </button>
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-panel-2 text-left text-xs text-muted">
            <tr>
              {heads.map((head) => (
                <th key={head} className="px-4 py-3 font-medium">
                  {head}
                </th>
              ))}
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={heads.length + 1} className="px-4 py-8 text-muted">
                  Nada cadastrado.
                </td>
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-line">
                {row.cells.map((cell) => (
                  <td key={cell} className="px-4 py-3 text-fg">
                    {cell}
                  </td>
                ))}
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => openEditor({ kind: row.kind, id: row.id })} className="h-9 text-sm">
                    Editar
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
