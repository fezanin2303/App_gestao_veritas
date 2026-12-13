import { useEffect, useState } from "react";
import { toast } from "sonner";
import { APP_VERSION, deltaApplies, versionBehind, type ReleaseManifest } from "@/lib/finance/release";
import { useFinance } from "@/lib/finance/store";

export function ChipUpdate() {
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null);

  useEffect(() => {
    void fetch("/release.json", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: ReleaseManifest) => setManifest(body))
      .catch(() => setManifest(null));
  }, []);

  if (!manifest || !versionBehind(APP_VERSION, manifest.version)) return null;
  const partial = deltaApplies(APP_VERSION, manifest);

  return (
    <button
      type="button"
      onClick={() => {
        const state = useFinance.getState();
        const payload = {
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
        link.download = "fluxo-antes-de-atualizar.json";
        link.click();
        URL.revokeObjectURL(url);
        toast.success(partial ? "Cópia salva. No Windows o pacote parcial entra com o programa fechado e o banco permanece." : "Cópia salva. Esta versão pede o instalador completo, não um programa portátil.");
      }}
      className="h-11 shrink-0 rounded-xl border border-line bg-panel px-3 text-left text-sm text-fg"
    >
      {partial ? `Atualização parcial ${manifest.version}` : `Instalador ${manifest.version}`}
    </button>
  );
}
