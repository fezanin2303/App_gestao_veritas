import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { APP_VERSION, versionBehind, type ReleaseManifest } from "@/lib/finance/release";
import { CLINIC_DB_NAME } from "@/lib/clinic/db";
import { CLOUD, loadSession, mirrorCloud, probeCloud, signInCloud, signOutCloud, type CloudProbe } from "@/lib/clinic/nuvem";
import { ROLE_LABEL, canExport, money, type Role } from "@/lib/finance/data";
import { useFinance, type BackupPayload, type EditorKind } from "@/lib/finance/store";

export const Route = createFileRoute("/ajustes")({ component: Ajustes });

function Ajustes() {
  const role = useFinance((state) => state.role);
  const setRole = useFinance((state) => state.setRole);
  const movements = useFinance((state) => state.movements);
  const accounts = useFinance((state) => state.accounts);
  const categories = useFinance((state) => state.categories);
  const services = useFinance((state) => state.services);
  const payers = useFinance((state) => state.payers);
  const methods = useFinance((state) => state.methods);
  const centers = useFinance((state) => state.centers);
  const partners = useFinance((state) => state.partners);
  const rules = useFinance((state) => state.rules);
  const bills = useFinance((state) => state.bills);
  const items = useFinance((state) => state.items);
  const stockMoves = useFinance((state) => state.stockMoves);
  const loadBackup = useFinance((state) => state.loadBackup);
  const openEditor = useFinance((state) => state.openEditor);
  const [release, setRelease] = useState<ReleaseManifest | null>(null);
  const [checking, setChecking] = useState(false);

  async function checkUpdate() {
    setChecking(true);
    try {
      const response = await fetch("/release.json", { cache: "no-store" });
      const manifest = (await response.json()) as ReleaseManifest;
      setRelease(manifest);
      toast.success(versionBehind(APP_VERSION, manifest.version) ? `Há a versão ${manifest.version}.` : "Esta instalação já está na versão publicada.");
    } catch {
      toast.error("Não foi possível ler o manifesto de atualização.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <Shell>
      <section className="rounded-2xl border border-line bg-panel p-5">
        <h2 className="text-2xl text-fg">Instalação e atualização</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          A versão deste programa é {APP_VERSION}. Ele se instala em Arquivos de Programas, pelo setup, e aceita instalação silenciosa. Não é uma pasta portátil. Quando a versão publicada traz um pacote parcial desta base, só os arquivos novos são trocados, com o programa fechado. O banco {CLINIC_DB_NAME} fica no perfil do computador e não viaja dentro do instalador.
        </p>
        <button type="button" onClick={() => void checkUpdate()} className="mt-4 h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink" disabled={checking}>
          {checking ? "Verificando" : "Verificar atualização"}
        </button>
        {release ? (
          <p className="mt-3 text-sm text-fg">
            Publicada {release.version}
            {release.portable ? "" : ` · pacote ${release.setup}`}
            {versionBehind(APP_VERSION, release.version) ? ` · ${release.notes}` : " · em dia"}
          </p>
        ) : null}
      </section>
      <CloudCard />
      <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
        <h2 className="text-xl text-fg">Cópia da base</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">Guarda caixa, sócios, estoque e cadastros deste computador. A nuvem só espelha. O projeto pessoal de investimentos não entra aqui.</p>
        <div className="mt-4 flex flex-wrap gap-2">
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
                partners: state.partners,
                rules: state.rules,
                bills: state.bills,
                movements: state.movements,
                items: state.items,
                stockMoves: state.stockMoves,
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
            className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink disabled:bg-ink disabled:text-muted"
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
        <p className="mt-3 text-xs text-muted">{movements.length} lançamentos · {stockMoves.length} movimentos de estoque</p>
      </section>
      <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
        <h2 className="text-xl text-fg">Quem está usando</h2>
        <div className="mt-4 grid gap-2 md:grid-cols-3">
          {(["secretaria", "gestor", "admin"] as Role[]).map((item) => (
            <button key={item} type="button" onClick={() => setRole(item)} className={"rounded-2xl border p-4 text-left " + (role === item ? "border-mint bg-panel-2" : "border-line")}>
              <span className="block text-sm text-fg">{ROLE_LABEL[item]}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Catalog title="Contas" create={() => openEditor({ kind: "account", id: null })} rows={accounts.map((item) => ({ id: item.id, label: `${item.name} · inicial ${money(item.opening)}`, kind: "account" as EditorKind }))} />
        <Catalog title="Categorias" create={() => openEditor({ kind: "category", id: null })} rows={categories.map((item) => ({ id: item.id, label: `${item.group} · ${item.name}`, kind: "category" as EditorKind }))} />
        <Catalog title="Sócios" create={() => openEditor({ kind: "partner", id: null })} rows={partners.map((item) => ({ id: item.id, label: `${item.name} · ${item.share}%`, kind: "partner" as EditorKind }))} />
        <Catalog title="Inventário" create={() => openEditor({ kind: "item", id: null })} rows={items.map((item) => ({ id: item.id, label: `${item.group} · ${item.name}`, kind: "item" as EditorKind }))} />
        <Catalog title="Serviços" create={() => openEditor({ kind: "service", id: null })} rows={services.map((item) => ({ id: item.id, label: item.name, kind: "service" as EditorKind }))} />
        <Catalog title="Convênios" create={() => openEditor({ kind: "payer", id: null })} rows={payers.map((item) => ({ id: item.id, label: item.name, kind: "payer" as EditorKind }))} />
        <Catalog title="Formas" create={() => openEditor({ kind: "method", id: null })} rows={methods.map((item) => ({ id: item.id, label: item.name, kind: "method" as EditorKind }))} />
        <Catalog title="Centros" create={() => openEditor({ kind: "center", id: null })} rows={centers.map((item) => ({ id: item.id, label: item.name, kind: "center" as EditorKind }))} />
        <Catalog title="Regras" create={() => openEditor({ kind: "rule", id: null })} rows={rules.map((item) => ({ id: item.id, label: money(item.amount), kind: "rule" as EditorKind }))} />
        <Catalog title="Recorrentes" create={() => openEditor({ kind: "bill", id: null })} rows={bills.map((item) => ({ id: item.id, label: `Dia ${item.day} · ${item.description}`, kind: "bill" as EditorKind }))} />
      </div>
      <p className="mt-4 text-xs text-muted">{movements.length} lançamentos nesta base. {canExport(role) ? "A gestão pode exportar em Relatórios." : "A exportação fica com a gestão."}</p>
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
    <section className="mt-3 rounded-2xl border border-line bg-panel p-5">
      <h2 className="text-xl text-fg">Espelho na nuvem</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Projeto {CLOUD.name}, região Ohio. O caixa de verdade fica neste computador. A nuvem só recebe uma cópia quando alguém entra e manda espelhar. O repositório é {CLOUD.repo.replace("https://github.com/", "")}.
      </p>
      <p className="mt-2 text-sm text-fg">{probeText}</p>
      {sessionEmail ? <p className="mt-2 text-sm text-mint">Sessão de {sessionEmail}</p> : null}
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
    </section>
  );
}

function Catalog({ title, rows, create }: { title: string; rows: Array<{ id: string; label: string; kind: EditorKind }>; create: () => void }) {
  const openEditor = useFinance((state) => state.openEditor);
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl text-fg">{title}</h2>
        <button type="button" onClick={create} className="h-10 text-sm text-mint">
          Novo
        </button>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id}>
            <button type="button" onClick={() => openEditor({ kind: row.kind, id: row.id })} className="flex w-full items-center justify-between gap-3 py-3 text-left">
              <span className="text-sm text-fg">{row.label}</span>
              <span className="text-xs text-mint">Editar</span>
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}
