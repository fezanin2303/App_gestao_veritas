import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeftRight, CalendarRange, Landmark, LayoutDashboard, Menu, Package, PieChart, Scale, ScrollText, Settings, Stethoscope, UserRound, X } from "lucide-react";
import { useState } from "react";
import { RecordEditor } from "@/components/editor";
import { AccessGate } from "@/components/access";
import { ChipUpdate } from "@/components/chip-update";
import { LaunchDialog } from "@/components/launch";
import { PERIODS, ROLE_LABEL, canOpen, periodRange, type Period, type Role } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

const NAV = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard },
  { to: "/orcamentos", label: "Orçamentos", icon: CalendarRange },
  { to: "/pacientes", label: "Clientes", icon: UserRound },
  { to: "/caixa", label: "Caixa", icon: ArrowLeftRight },
  { to: "/lucro", label: "Lucro", icon: Scale },
  { to: "/inventario", label: "Inventário", icon: Package },
  { to: "/contas", label: "Contas", icon: Landmark },
  { to: "/servicos", label: "Serviços", icon: Stethoscope },
  { to: "/relatorios", label: "Relatórios", icon: PieChart },
  { to: "/auditoria", label: "Auditoria", icon: ScrollText },
  { to: "/ajustes", label: "Cadastros", icon: Settings },
] as const;

const TITLES: Record<string, string> = {
  "/": "Visão geral",
  "/orcamentos": "Orçamentos",
  "/pacientes": "Clientes",
  "/caixa": "Caixa",
  "/lucro": "Lucro e retiradas",
  "/inventario": "Inventário",
  "/notas": "Notas fiscais",
  "/mes": "Mês a mês",
  "/contas": "Contas",
  "/servicos": "Serviços e convênios",
  "/relatorios": "Relatórios",
  "/auditoria": "Auditoria",
  "/ajustes": "Cadastros",
};

function NavLinks({ path, role, onNavigate }: { path: string; role: Role; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.filter((item) => canOpen(role, item.to)).map((item) => {
        const active = path === item.to;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={"flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium " + (active ? "bg-mint text-white" : "text-fg hover:bg-panel-2")}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const role = useFinance((state) => state.role);
  const period = useFinance((state) => state.period);
  const logout = useFinance((state) => state.logout);
  const users = useFinance((state) => state.users);
  const sessionUserId = useFinance((state) => state.sessionUserId);
  const who = users.find((item) => item.id === sessionUserId);
  const closedThrough = useFinance((state) => state.closedThrough);
  const setPeriod = useFinance((state) => state.setPeriod);
  const openLaunch = useFinance((state) => state.openLaunch);
  const [menu, setMenu] = useState(false);
  const title = TITLES[path] ?? "Fluxo";
  const range = periodRange(period);

  return (
    <AccessGate>
    <div className="min-h-screen bg-ink text-fg md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-panel md:flex">
        <div className="px-5 py-6">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <NavLinks path={path} role={role} />
        </div>
        <div className="border-t border-line px-3 py-4">
          <p className="px-1 text-xs text-muted">{who?.name ?? ROLE_LABEL[role]}</p>
          <button type="button" onClick={logout} className="mt-2 h-10 px-1 text-sm text-fg">
            Sair
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-line bg-ink/95 px-4 py-4 backdrop-blur md:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-3">
              <button type="button" className="inline-flex size-11 items-center justify-center rounded-xl border border-line bg-panel text-fg md:hidden" onClick={() => setMenu(true)} aria-label="Abrir menu">
                <Menu className="size-5" />
              </button>
              <div>
                <p className="text-xs text-muted">Consultório Vanessa Klein · {ROLE_LABEL[role]}</p>
                <h1 className="text-3xl text-fg">{title}</h1>
                <p className="text-sm text-muted">{range.label}</p>
                {closedThrough ? <p className="text-sm text-muted">Fechado até {closedThrough}. A secretária vê, mas não altera.</p> : null}
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-panel-2 p-1">
                {PERIODS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setPeriod(item.id as Period)} className={"h-10 shrink-0 rounded-lg px-3 text-sm font-medium " + (period === item.id ? "bg-mint text-white" : "text-fg hover:bg-white")}>
                    {item.label}
                  </button>
                ))}
              </div>
              <ChipUpdate />
              <button type="button" onClick={() => openLaunch()} className="h-11 rounded-xl bg-mint px-4 text-sm font-semibold text-mint-ink">
                Lançar
              </button>
            </div>
          </div>
        </header>
        <main className="px-4 py-5 md:px-8 md:py-6">
          {canOpen(role, path) ? children : <p className="text-sm text-muted">Este perfil não abre esta tela. A secretária lança o caixa e vê o saldo. Relatórios, lucro e cadastros ficam com a gestão.</p>}
        </main>
      </div>
      {menu ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Fechar menu" onClick={() => setMenu(false)} />
          <aside className="relative flex h-full w-72 flex-col bg-panel">
            <div className="flex items-center justify-between px-5 py-5">
              <Brand />
              <button type="button" aria-label="Fechar" onClick={() => setMenu(false)} className="size-11">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3">
              <NavLinks path={path} role={role} onNavigate={() => setMenu(false)} />
            </div>
            <div className="border-t border-line px-3 py-4">
              <p className="px-1 text-xs text-muted">{who?.name ?? ROLE_LABEL[role]}</p>
              <button type="button" onClick={logout} className="mt-2 h-10 px-1 text-sm text-fg">
                Sair
              </button>
            </div>
          </aside>
        </div>
      ) : null}
      <LaunchDialog />
      <RecordEditor />
    </div>
    </AccessGate>
  );
}

function Brand() {
  return (
    <div>
      <img src="/logo-vanessa.svg" alt="Consultório Vanessa Klein" className="h-8 w-full object-contain object-left" />
      <p className="mt-2 text-xs text-muted">Neste computador</p>
    </div>
  );
}
