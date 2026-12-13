import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeftRight, CalendarRange, FileText, Landmark, LayoutDashboard, Menu, Package, PieChart, Scale, ScrollText, Settings, Stethoscope, X } from "lucide-react";
import { useState } from "react";
import { RecordEditor } from "@/components/editor";
import { ChipUpdate } from "@/components/chip-update";
import { LaunchDialog } from "@/components/launch";
import { PERIODS, ROLE_LABEL, periodRange, type Period, type Role } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

const NAV = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard },
  { to: "/caixa", label: "Caixa", icon: ArrowLeftRight },
  { to: "/lucro", label: "Lucro", icon: Scale },
  { to: "/inventario", label: "Inventário", icon: Package },
  { to: "/notas", label: "Notas fiscais", icon: FileText },
  { to: "/mes", label: "Mês a mês", icon: CalendarRange },
  { to: "/contas", label: "Contas", icon: Landmark },
  { to: "/servicos", label: "Serviços", icon: Stethoscope },
  { to: "/relatorios", label: "Relatórios", icon: PieChart },
  { to: "/auditoria", label: "Auditoria", icon: ScrollText },
  { to: "/ajustes", label: "Cadastros", icon: Settings },
] as const;

const TITLES: Record<string, string> = {
  "/": "Visão geral",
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

function NavLinks({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = path === item.to;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={"flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium " + (active ? "bg-panel-2 text-mint" : "text-muted hover:bg-panel-2 hover:text-fg")}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function RoleSwitch({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  const roles: Role[] = ["secretaria", "gestor", "admin"];
  return (
    <div className="grid grid-cols-3 gap-1 rounded-xl bg-ink p-1">
      {roles.map((item) => (
        <button key={item} type="button" onClick={() => onChange(item)} className={"h-10 rounded-lg text-xs font-medium " + (role === item ? "bg-mint text-mint-ink" : "text-muted hover:text-fg")}>
          {ROLE_LABEL[item]}
        </button>
      ))}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const role = useFinance((state) => state.role);
  const period = useFinance((state) => state.period);
  const setRole = useFinance((state) => state.setRole);
  const setPeriod = useFinance((state) => state.setPeriod);
  const openLaunch = useFinance((state) => state.openLaunch);
  const [menu, setMenu] = useState(false);
  const title = TITLES[path] ?? "Fluxo";
  const range = periodRange(period);

  return (
    <div className="min-h-screen bg-ink text-fg md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-panel md:flex">
        <div className="px-5 py-6">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <NavLinks path={path} />
        </div>
        <div className="border-t border-line px-3 py-4">
          <p className="mb-2 px-1 text-xs text-muted">Ver como</p>
          <RoleSwitch role={role} onChange={setRole} />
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
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex gap-1 overflow-x-auto rounded-xl bg-panel p-1">
                {PERIODS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setPeriod(item.id as Period)} className={"h-10 shrink-0 rounded-lg px-3 text-sm font-medium " + (period === item.id ? "bg-panel-2 text-fg" : "text-muted hover:text-fg")}>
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
        <main className="px-4 py-5 md:px-8 md:py-6">{children}</main>
      </div>
      {menu ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-ink/80" aria-label="Fechar menu" onClick={() => setMenu(false)} />
          <aside className="relative flex h-full w-72 flex-col bg-panel">
            <div className="flex items-center justify-between px-5 py-5">
              <Brand />
              <button type="button" aria-label="Fechar" onClick={() => setMenu(false)} className="size-11">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3">
              <NavLinks path={path} onNavigate={() => setMenu(false)} />
            </div>
            <div className="border-t border-line px-3 py-4">
              <RoleSwitch
                role={role}
                onChange={(next) => {
                  setRole(next);
                  setMenu(false);
                }}
              />
            </div>
          </aside>
        </div>
      ) : null}
      <LaunchDialog />
      <RecordEditor />
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-end justify-center gap-1 rounded-xl bg-ink pb-2" aria-hidden="true">
        <span className="h-3 w-1 rounded-full bg-mint" />
        <span className="h-5 w-1 rounded-full bg-fg" />
        <span className="h-2 w-1 rounded-full bg-clay" />
      </span>
      <span>
        <span className="block font-display text-2xl leading-none text-fg">Fluxo</span>
        <span className="text-xs text-muted">Neste computador</span>
      </span>
    </div>
  );
}
