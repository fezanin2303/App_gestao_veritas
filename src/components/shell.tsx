import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeftRight, CalendarRange, Landmark, LayoutDashboard, LogOut, Package, PieChart, Scale, ScrollText, Settings, Stethoscope, UserRound } from "lucide-react";
import { RecordEditor } from "@/components/editor";
import { AccessGate } from "@/components/access";
import { ChipUpdate } from "@/components/chip-update";
import { LaunchDialog } from "@/components/launch";
import { PERIODS, ROLE_LABEL, canOpen, periodRange, type Period, type Role } from "@/lib/finance/data";
import { APP_VERSION } from "@/lib/finance/release";
import { useFinance } from "@/lib/finance/store";

const NAV = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard, group: "Operação" },
  { to: "/caixa", label: "Caixa", icon: ArrowLeftRight, group: "Operação" },
  { to: "/contas", label: "Contas", icon: Landmark, group: "Operação" },
  { to: "/lucro", label: "Lucro", icon: Scale, group: "Operação" },
  { to: "/pacientes", label: "Clientes", icon: UserRound, group: "Comercial" },
  { to: "/orcamentos", label: "Orçamentos", icon: CalendarRange, group: "Comercial" },
  { to: "/servicos", label: "Serviços", icon: Stethoscope, group: "Comercial" },
  { to: "/inventario", label: "Inventário", icon: Package, group: "Estoque" },
  { to: "/relatorios", label: "Relatórios", icon: PieChart, group: "Gestão" },
  { to: "/auditoria", label: "Auditoria", icon: ScrollText, group: "Gestão" },
  { to: "/ajustes", label: "Cadastros", icon: Settings, group: "Gestão" },
] as const;

const GROUPS = ["Operação", "Comercial", "Estoque", "Gestão"] as const;

const TITLES: Record<string, string> = {
  "/": "Visão geral",
  "/orcamentos": "Orçamentos",
  "/pacientes": "Clientes",
  "/caixa": "Caixa",
  "/lucro": "Lucro e retiradas",
  "/inventario": "Inventário",
  "/contas": "Contas",
  "/servicos": "Serviços e convênios",
  "/relatorios": "Relatórios",
  "/auditoria": "Auditoria",
  "/ajustes": "Cadastros",
};

function NavLinks({ path, role }: { path: string; role: Role }) {
  const visible = NAV.filter((item) => canOpen(role, item.to));
  return (
    <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-3">
      {GROUPS.map((group) => {
        const items = visible.filter((item) => item.group === group);
        if (items.length === 0) return null;
        return (
          <div key={group}>
            <p className="hidden px-3 pb-1 text-[11px] font-semibold tracking-wide text-muted uppercase md:block">{group}</p>
            <div className="flex flex-col gap-0.5">
              {items.map((item) => {
                const active = path === item.to;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={"flex h-10 items-center justify-center gap-2.5 rounded-xl px-2 text-sm md:justify-start md:px-3 " + (active ? "bg-mint font-medium text-white" : "text-fg hover:bg-panel-2")}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="hidden md:inline">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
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
  const title = TITLES[path] ?? "Fluxo";
  const range = periodRange(period);
  const userLabel = who?.name ?? ROLE_LABEL[role];

  return (
    <AccessGate>
      <div className="flex h-screen bg-[#f3f3f3] text-fg">
        <aside className="flex w-16 shrink-0 flex-col border-r border-line bg-white md:w-60">
          <div className="flex h-16 items-center justify-center border-b border-line px-3 md:justify-start">
            <span className="text-sm font-semibold text-mint md:hidden">F</span>
            <img src="/logo-vanessa.svg" alt="Vanessa Klein" className="hidden h-7 w-auto md:block" />
          </div>
          <NavLinks path={path} role={role} />
          <div className="border-t border-line p-2">
            <p className="hidden truncate px-3 text-xs text-muted md:block">{userLabel} · {ROLE_LABEL[role]}</p>
            <button type="button" onClick={logout} className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm hover:bg-panel-2 md:justify-start md:px-3" title="Sair">
              <LogOut className="size-4" />
              <span className="hidden md:inline">Sair</span>
            </button>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 flex-col gap-3 border-b border-line bg-white px-4 py-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
              <p className="text-xs text-muted">{range.label}{closedThrough ? ` · fechado até ${closedThrough}` : ""}</p>
            </div>
            <div className="flex flex-1 items-center gap-2 sm:justify-end">
              <div className="flex gap-0.5 overflow-x-auto rounded-xl bg-panel-2 p-1">
                {PERIODS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setPeriod(item.id as Period)} className={"h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium " + (period === item.id ? "bg-white text-fg shadow-sm" : "text-muted")}>
                    {item.label}
                  </button>
                ))}
              </div>
              <ChipUpdate />
              <button type="button" onClick={() => openLaunch()} className="h-9 shrink-0 rounded-xl bg-mint px-3 text-sm font-semibold text-white">
                Lançar
              </button>
            </div>
          </header>
          <main className="min-h-0 flex-1 overflow-auto p-4">
            {canOpen(role, path) ? children : <p className="text-sm text-muted">Este perfil não abre este módulo.</p>}
          </main>
          <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-line bg-white px-4 text-[11px] text-muted">
            <span>Consultório Vanessa Klein</span>
            <span className="flex-1" />
            <span>v{APP_VERSION}</span>
          </footer>
        </div>
        <LaunchDialog />
        <RecordEditor />
      </div>
    </AccessGate>
  );
}
