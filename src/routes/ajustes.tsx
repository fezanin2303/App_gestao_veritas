import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/shell";
import { APP_VERSION, versionBehind, type ReleaseManifest } from "@/lib/finance/release";
import { baixarCopia, instalarAtualizacao } from "@/lib/finance/atualizar";
import { CLINIC_DB_NAME } from "@/lib/clinic/db";
import { CLOUD, loadSession, mirrorCloud, probeCloud, signInCloud, signOutCloud, type CloudProbe } from "@/lib/clinic/nuvem";
import { canExport } from "@/lib/finance/data";
import { useFinance, type BackupPayload } from "@/lib/finance/store";

export const Route = createFileRoute("/ajustes")({ component: Ajustes });

function Ajustes() {
  const role = useFinance((state) => state.role);
  const movements = useFinance((state) => state.movements);
  const stockMoves = useFinance((state) => state.stockMoves);
  const loadBackup = useFinance((state) => state.loadBackup);
  const [release, setRelease] = useState<ReleaseManifest | null>(null);
  const [checking, setChecking] = useState(false);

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
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Sistema</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">Atualização, cópia e espelho. Cadastro de conta, categoria, plano e o restante fica cada um na própria tela.</p>
        <div className="mt-4 space-y-3">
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
