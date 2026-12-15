import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { Toaster } from "sonner";
import { useFinance } from "@/lib/finance/store";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Fluxo · Controle do consultório" },
      { name: "description", content: "Caixa, lucro após retiradas e inventário do consultório." },
      { name: "theme-color", content: "#ffffff" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: Root,
});

function FinanceBoot() {
  useEffect(() => {
    let unsubscribe = () => {};
    let cancel = false;
    void (async () => {
      const { loadClinic, startClinicPersistence } = await import("@/lib/clinic/db");
      const saved = await loadClinic();
      if (cancel) return;
      if (saved) useFinance.setState(saved);
      unsubscribe = startClinicPersistence(
        () => useFinance.getState(),
        (listener) => useFinance.subscribe(listener),
      );
    })();
    return () => {
      cancel = true;
      unsubscribe();
    };
  }, []);
  return null;
}

function Root() {
  return (
    <html lang="pt-BR" className="font-sans antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <FinanceBoot />
          <Outlet />
          <Toaster theme="light" position="top-center" />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
