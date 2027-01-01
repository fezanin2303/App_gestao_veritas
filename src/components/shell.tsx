import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Package, PieChart, Settings, UserRound } from "lucide-react";
import { useState } from "react";
import { RecordEditor } from "@/components/editor";
import { AccessGate } from "@/components/access";
import { ChipUpdate } from "@/components/chip-update";
import { LaunchDialog } from "@/components/launch";
import { PERIODS, ROLE_LABEL, canOpen, periodRange, type Period, type Role } from "@/lib/finance/data";
import { APP_VERSION } from "@/lib/finance/release";
import { useFinance } from "@/lib/finance/store";

type StaticTo = "/" | "/caixa" | "/contas" | "/lucro" | "/pacientes" | "/orcamentos" | "/inventario" | "/relatorios" | "/auditoria" | "/ajustes";
type Item = { label: string; to: StaticTo; tipo?: string };

const MENUS: Array<{ id: string; label: string; icon: typeof LayoutDashboard; items: Item[] }> = [
  {
    id: "operacao",
    label: "Operação",
    icon: LayoutDashboard,
    items: [
      { label: "Visão geral", to: "/" },
      { label: "Caixa", to: "/caixa" },
      { label: "Saldos", to: "/contas" },
      { label: "Lucro", to: "/lucro" },
    ],
  },
  {
    id: "comercial",
    label: "Comercial",
    icon: UserRound,
    items: [
      { label: "Clientes", to: "/pacientes" },
      { label: "Orçamentos", to: "/orcamentos" },
    ],
  },
  {
    id: "estoque",
    label: "Estoque",
    icon: Package,
    items: [
      { label: "Posição", to: "/inventario" },
      { label: "Itens", to: "/inventario", tipo: "itens" },
      { label: "Consumo", to: "/inventario", tipo: "consumo" },
    ],
  },
  {
    id: "cadastros",
    label: "Cadastros",
    icon: Settings,
    items: [
      { label: "Contas e caixas", to: "/caixa", tipo: "contas" },
      { label: "Formas de pagamento", to: "/caixa", tipo: "formas" },
      { label: "Categorias", to: "/caixa", tipo: "categorias" },
      { label: "Subcategorias", to: "/caixa", tipo: "subcategorias" },
      { label: "Serviços", to: "/caixa", tipo: "servicos" },
      { label: "Planos de saúde", to: "/caixa", tipo: "planos" },
      { label: "Tabela de preços", to: "/caixa", tipo: "precos" },
      { label: "Centros de custo", to: "/caixa", tipo: "centros" },
      { label: "Fornecedores", to: "/caixa", tipo: "fornecedores" },
      { label: "Sócios", to: "/caixa", tipo: "socios" },
      { label: "Contas fixas", to: "/caixa", tipo: "recorrentes" },
    ],
  },
  {
    id: "gestao",
    label: "Gestão",
    icon: PieChart,
    items: [
      { label: "Relatórios", to: "/relatorios" },
      { label: "Auditoria", to: "/auditoria" },
      { label: "Usuários", to: "/ajustes", tipo: "usuarios" },
      { label: "Sistema", to: "/ajustes" },
    ],
  },
];

const TITLES: Record<string, string> = {
  "/": "Visão geral",
  "/orcamentos": "Orçamentos",
  "/pacientes": "Clientes",
  "/caixa": "Caixa",
  "/lucro": "Lucro e retiradas",
  "/inventario": "Inventário",
  "/contas": "Saldos",
  "/relatorios": "Relatórios",
  "/auditoria": "Auditoria",
  "/ajustes": "Sistema",
  "/cadastros/contas": "Contas e caixas",
  "/cadastros/formas": "Formas de pagamento",
  "/cadastros/categorias": "Categorias",
  "/cadastros/subcategorias": "Subcategorias",
  "/cadastros/servicos": "Serviços",
  "/cadastros/planos": "Planos de saúde",
  "/cadastros/precos": "Tabela de preços",
  "/cadastros/centros": "Centros de custo",
  "/cadastros/fornecedores": "Fornecedores",
  "/cadastros/socios": "Sócios",
  "/cadastros/recorrentes": "Contas fixas",
  "/cadastros/itens": "Itens de estoque",
  "/cadastros/consumo": "Consumo do serviço",
  "/cadastros/usuarios": "Usuários",
};

function hrefOf(item: Item) {
  return item.tipo ? `/cadastros/${item.tipo}` : item.to;
}

function groupFor(path: string) {
  if (path.startsWith("/cadastros/itens") || path.startsWith("/cadastros/consumo")) return "estoque";
  if (path.startsWith("/cadastros/usuarios")) return "gestao";
  if (path.startsWith("/cadastros/")) return "cadastros";
  return MENUS.find((menu) => menu.items.some((item) => !item.tipo && item.to === path))?.id ?? "operacao";
}

function NavLinks({ path, role }: { path: string; role: Role }) {
  const [opened, setOpened] = useState<string | null>(null);
  const current = opened ?? groupFor(path);
  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3">
      {MENUS.map((menu) => {
        const items = menu.items.filter((item) => canOpen(role, hrefOf(item)));
        if (items.length === 0) return null;
        const Icon = menu.icon;
        const open = current === menu.id;
        return (
          <div key={menu.id}>
            <button type="button" onClick={() => setOpened(open ? "" : menu.id)} className={"flex h-10 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold " + (open ? "text-fg" : "text-muted hover:bg-panel-2")}>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {menu.label}
            </button>
            {open ? (
              <div className="mb-1 ml-4 border-l border-line">
                {items.map((item) => {
                  const href = hrefOf(item);
                  const active = path === href;
                  const className = "flex h-8 items-center rounded-lg px-3 text-sm " + (active ? "bg-mint font-medium text-white" : "text-fg hover:bg-panel-2");
                  if (item.tipo) {
                    return (
                      <Link key={item.tipo} to="/cadastros/$tipo" params={{ tipo: item.tipo }} className={className}>
                        {item.label}
                      </Link>
                    );
                  }
                  return (
                    <Link key={item.to} to={item.to} className={className}>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ) : null}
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
        <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-white">
          <div className="flex h-16 items-center border-b border-line px-3">
            <img src="/logo-vanessa.svg" alt="Vanessa Klein" className="h-7 w-auto" />
          </div>
          <NavLinks path={path} role={role} />
          <div className="border-t border-line p-2">
            <p className="truncate px-3 text-xs text-muted">{userLabel} · {ROLE_LABEL[role]}</p>
            <button type="button" onClick={logout} className="mt-1 flex h-10 w-full items-center gap-2 rounded-xl px-3 text-sm hover:bg-panel-2" title="Sair">
              <LogOut className="size-4" />
              Sair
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
