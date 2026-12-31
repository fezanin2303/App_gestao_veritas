import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeftRight, CalendarRange, Landmark, LayoutDashboard, Package, PieChart, Scale, ScrollText, Settings, Stethoscope, UserRound } from "lucide-react";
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
  "/notas": "Notas fiscais",
  "/mes": "Mês a mês",
  "/contas": "Contas",
  "/servicos": "Serviços e convênios",
  "/relatorios": "Relatórios",
  "/auditoria": "Auditoria",
  "/ajustes": "Cadastros",
};

function NavLinks({ path, role, compact }: { path: string; role: Role; compact?: boolean }) {
  const visible = NAV.filter((item) => canOpen(role, item.to));
  if (compact) {
    return (
      <nav className="flex gap-1 overflow-x-auto">
        {visible.map((item) => {
          const active = path === item.to;
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className={"flex h-8 shrink-0 items-center gap-1.5 px-2 text-xs " + (active ? "bg-mint text-white" : "text-fg hover:bg-panel-2")}>
              <Icon className="size-3.5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <nav>
      {GROUPS.map((group) => {
        const items = visible.filter((item) => item.group === group);
        if (items.length === 0) return null;
        return (
          <div key={group} className="mb-2">
            <p className="px-2 py-1 text-[10px] font-semibold tracking-wide text-muted uppercase">{group}</p>
            {items.map((item) => {
              const active = path === item.to;
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} className={"flex h-7 items-center gap-2 border-l-2 px-2 text-xs " + (active ? "border-mint bg-white font-semibold text-fg" : "border-transparent text-fg hover:bg-white")}>
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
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
      <div className="flex h-screen flex-col bg-[#e4e4e4] text-fg">
        <header className="flex h-9 shrink-0 items-center gap-3 bg-mint px-3 text-white">
          <img src="/logo-vanessa.svg" alt="" className="h-5 brightness-0 invert" />
          <span className="text-xs font-semibold">Fluxo</span>
          <span className="hidden text-[11px] text-white/80 sm:inline">Consultório Vanessa Klein</span>
          <span className="flex-1" />
          <span className="truncate text-[11px]">{userLabel}</span>
          <button type="button" onClick={logout} className="text-[11px] underline-offset-2 hover:underline">
            Sair
          </button>
        </header>
        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-52 shrink-0 flex-col border-r border-line bg-[#f4f4f4] md:flex">
            <div className="flex-1 overflow-y-auto py-2">
              <NavLinks path={path} role={role} />
            </div>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-white px-2">
              <h1 className="shrink-0 text-sm font-semibold">{title}</h1>
              <span className="hidden truncate text-xs text-muted sm:inline">{range.label}</span>
              {closedThrough ? <span className="hidden truncate text-xs text-muted lg:inline">Fechado até {closedThrough}</span> : null}
              <span className="flex-1" />
              <select className="h-7 border border-line bg-white px-1 text-xs" value={period} onChange={(event) => setPeriod(event.target.value as Period)} aria-label="Período">
                {PERIODS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChipUpdate />
              <button type="button" onClick={() => openLaunch()} className="h-7 shrink-0 bg-mint px-3 text-xs font-semibold text-white">
                Novo lançamento
              </button>
            </div>
            <div className="shrink-0 border-b border-line bg-[#f7f7f7] px-1 py-1 md:hidden">
              <NavLinks path={path} role={role} compact />
            </div>
            <main className="min-h-0 flex-1 overflow-auto p-2">
              {canOpen(role, path) ? children : <p className="text-xs text-muted">Este perfil não abre este módulo.</p>}
            </main>
            <footer className="flex h-6 shrink-0 items-center gap-3 border-t border-line bg-[#f3f3f3] px-2 text-[11px] text-muted">
              <span>{userLabel}</span>
              <span>{ROLE_LABEL[role]}</span>
              <span>{range.label}</span>
              <span className="flex-1" />
              <span>v{APP_VERSION}</span>
            </footer>
          </div>
        </div>
        <LaunchDialog />
        <RecordEditor />
      </div>
    </AccessGate>
  );
}
