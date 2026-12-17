import { useEffect, useState } from "react";
import { toast } from "sonner";
import { APP_VERSION, deltaApplies, versionBehind, type ReleaseManifest } from "@/lib/finance/release";
import { baixarCopia, instalarAtualizacao } from "@/lib/finance/atualizar";

export function ChipUpdate() {
  const [manifest, setManifest] = useState<ReleaseManifest | null>(null);

  useEffect(() => {
    void fetch("/api/latest", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: ReleaseManifest) => setManifest(body.ok === false ? null : body))
      .catch(() => setManifest(null));
  }, []);

  if (!manifest?.version || !versionBehind(APP_VERSION, manifest.version)) return null;
  const partial = deltaApplies(APP_VERSION, manifest);

  return (
    <button
      type="button"
      onClick={() => {
        baixarCopia();
        void instalarAtualizacao(manifest).then((mode) => {
          toast.success(mode === "windows" ? "Cópia salva. O Fluxo vai fechar e instalar a tag nova. O caixa fica neste computador." : partial ? "Cópia salva. Baixe o pacote da tag no GitHub." : "Cópia salva. Baixe o setup da tag no GitHub.");
        });
      }}
      className="h-11 shrink-0 rounded-xl border border-line bg-panel px-3 text-left text-sm text-fg"
    >
      {partial ? `Atualização parcial ${manifest.version}` : `Atualizar para ${manifest.version}`}
    </button>
  );
}
