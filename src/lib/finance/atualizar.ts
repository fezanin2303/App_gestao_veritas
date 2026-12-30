import { APP_VERSION, deltaApplies, type ReleaseManifest } from "@/lib/finance/release";
import { useFinance, type BackupPayload } from "@/lib/finance/store";

export function baixarCopia() {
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
  link.download = "fluxo-antes-de-atualizar.json";
  link.click();
  URL.revokeObjectURL(url);
}

export async function instalarAtualizacao(manifest: ReleaseManifest): Promise<"windows" | "github"> {
  const response = await fetch("/api/atualizar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ version: APP_VERSION, delta: deltaApplies(APP_VERSION, manifest) }),
  });
  if (response.status === 202) return "windows";
  if (manifest.htmlUrl) window.open(manifest.htmlUrl, "_blank", "noopener");
  return "github";
}
