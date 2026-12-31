import { Bar, CartesianGrid, Cell, ComposedChart, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartRow, Slice } from "@/lib/finance/data";
import { money } from "@/lib/finance/data";

const tip = {
  cursor: { fill: "rgba(140, 3, 28, 0.06)" },
  contentStyle: { background: "#ffffff", border: "1px solid #e6e6e6", borderRadius: 10, color: "#000000", fontSize: 12, boxShadow: "0 8px 24px rgba(0,0,0,0.06)" },
};

const SLICE_COLORS = ["#8C031C", "#000000", "#5c1a28", "#737373", "#a3a3a3", "#d6d6d6"];

function axes() {
  return (
    <>
      <CartesianGrid stroke="#eeeeee" vertical={false} />
      <XAxis dataKey="label" stroke="#525252" fontSize={11} tickLine={false} axisLine={false} />
      <YAxis stroke="#525252" fontSize={11} tickLine={false} axisLine={false} width={36} tickFormatter={(value: number) => (Math.abs(value) >= 1000 ? `${Math.round(value / 1000)}k` : String(value))} />
    </>
  );
}

function barLabel(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const row = data as { label?: string; payload?: { label?: string } };
  return String(row.payload?.label ?? row.label ?? "");
}

export function FlowChart({ rows, active, onSelect }: { rows: ChartRow[]; active?: string; onSelect?: (label: string) => void }) {
  if (rows.length === 0) return <EmptyChart />;
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} barGap={2} onClick={(state) => { const label = barLabel(state?.activePayload?.[0]); if (label) onSelect?.(label); }}>
          {axes()}
          <Tooltip {...tip} formatter={(value) => money(Number(value ?? 0))} />
          <Bar dataKey="entradas" name="Entradas" fill="#000000" radius={[5, 5, 0, 0]} cursor="pointer">
            {rows.map((row) => (
              <Cell key={`in-${row.label}`} fill="#000000" fillOpacity={!active || active === row.label ? 1 : 0.25} />
            ))}
          </Bar>
          <Bar dataKey="saidas" name="Contas" fill="#8C031C" radius={[5, 5, 0, 0]} cursor="pointer">
            {rows.map((row) => (
              <Cell key={`out-${row.label}`} fill="#8C031C" fillOpacity={!active || active === row.label ? 1 : 0.25} />
            ))}
          </Bar>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthChart({ rows, active, onSelect }: { rows: Array<ChartRow & { lucro: number }>; active?: string; onSelect?: (label: string) => void }) {
  if (rows.length === 0) return <EmptyChart />;
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} barGap={2} onClick={(state) => { const label = barLabel(state?.activePayload?.[0]); if (label) onSelect?.(label); }}>
          {axes()}
          <Tooltip {...tip} formatter={(value) => money(Number(value ?? 0))} />
          <Bar dataKey="entradas" name="Entradas" fill="#000000" radius={[5, 5, 0, 0]} cursor="pointer">
            {rows.map((row) => (
              <Cell key={`in-${row.label}`} fill="#000000" fillOpacity={!active || active === row.label ? 1 : 0.25} />
            ))}
          </Bar>
          <Bar dataKey="saidas" name="Contas" fill="#8C031C" radius={[5, 5, 0, 0]} cursor="pointer">
            {rows.map((row) => (
              <Cell key={`out-${row.label}`} fill="#8C031C" fillOpacity={!active || active === row.label ? 1 : 0.25} />
            ))}
          </Bar>
          <Line dataKey="lucro" name="Após retiradas" stroke="#8C031C" strokeWidth={2.4} dot={{ r: 3, fill: "#8C031C" }} activeDot={{ r: 5 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SliceChart({ rows, active, onSelect }: { rows: Slice[]; active?: string; onSelect?: (id: string) => void }) {
  if (rows.length === 0) return <EmptyChart />;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={2} cursor="pointer" onClick={(entry) => onSelect?.(String(entry.id ?? ""))}>
            {rows.map((row, index) => (
              <Cell key={row.id} fill={SLICE_COLORS[index % SLICE_COLORS.length]} fillOpacity={!active || active === row.id ? 1 : 0.3} />
            ))}
          </Pie>
          <Tooltip {...tip} formatter={(value) => money(Number(value ?? 0))} />
        </PieChart>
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
          <Line dataKey="saldo" name="Em caixa" stroke="#000000" strokeWidth={2.4} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function EmptyChart() {
  return <p className="flex h-48 items-center text-sm text-muted">Sem movimento neste período. O gráfico aparece no primeiro lançamento.</p>;
}