import { Bar, CartesianGrid, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartRow } from "@/lib/finance/data";
import { money } from "@/lib/finance/data";

const tip = {
  cursor: { fill: "var(--color-panel-2)" },
  contentStyle: { background: "#ffffff", border: "1px solid #e6e6e6", borderRadius: 12, color: "#000000" },
};

function axes() {
  return (
    <>
      <CartesianGrid stroke="#e6e6e6" vertical={false} />
      <XAxis dataKey="label" stroke="#3a3a3a" fontSize={12} tickLine={false} axisLine={false} />
      <YAxis stroke="#3a3a3a" fontSize={12} tickLine={false} axisLine={false} width={42} tickFormatter={(value: number) => (Math.abs(value) >= 1000 ? `${Math.round(value / 1000)}k` : String(value))} />
    </>
  );
}

export function FlowChart({ rows }: { rows: ChartRow[] }) {
  if (rows.length === 0) return <EmptyChart />;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} barGap={2}>
          {axes()}
          <Tooltip {...tip} formatter={(value) => money(Number(value ?? 0))} />
          <Bar dataKey="entradas" name="Entradas" fill="#000000" radius={[4, 4, 0, 0]} />
          <Bar dataKey="saidas" name="Contas" fill="#8C031C" radius={[4, 4, 0, 0]} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthChart({ rows }: { rows: Array<ChartRow & { lucro: number }> }) {
  if (rows.length === 0) return <EmptyChart />;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} barGap={2}>
          {axes()}
          <Tooltip {...tip} formatter={(value) => money(Number(value ?? 0))} />
          <Bar dataKey="entradas" name="Entradas" fill="#000000" radius={[4, 4, 0, 0]} />
          <Bar dataKey="saidas" name="Contas" fill="#8C031C" radius={[4, 4, 0, 0]} />
          <Line dataKey="lucro" name="Após retiradas" stroke="#8C031C" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BalanceChart({ rows }: { rows: Array<{ label: string; saldo: number }> }) {
  if (rows.length === 0) return <EmptyChart />;
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows}>
          {axes()}
          <Tooltip {...tip} formatter={(value) => money(Number(value ?? 0))} />
          <Line dataKey="saldo" name="Em caixa" stroke="#000000" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function EmptyChart() {
  return <p className="flex h-40 items-center text-sm text-muted">Sem movimento neste período. O gráfico aparece quando houver lançamento.</p>;
}