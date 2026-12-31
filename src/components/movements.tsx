import { formatDay, labelOf, money, type Movement, type NfStatus } from "@/lib/finance/data";
import { useFinance } from "@/lib/finance/store";

export function MovementList({ items, empty }: { items: Movement[]; empty: string }) {
  const openLaunch = useFinance((state) => state.openLaunch);
  const setNf = useFinance((state) => state.setNf);
  const accounts = useFinance((state) => state.accounts);
  const methods = useFinance((state) => state.methods);
  if (items.length === 0) {
    return <p className="rounded-2xl border border-line bg-panel px-4 py-8 text-sm text-muted">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto border border-line bg-white">
      <table className="w-full min-w-[720px] text-xs">
        <thead className="bg-panel-2 text-left text-[11px] text-muted">
          <tr>
            <th className="px-2 py-1.5 font-medium">Quando</th>
            <th className="px-2 py-1.5 font-medium">Histórico</th>
            <th className="px-2 py-1.5 font-medium">Conta</th>
            <th className="px-2 py-1.5 font-medium">Nota</th>
            <th className="px-2 py-1.5 text-right font-medium">Valor</th>
            <th className="px-2 py-1.5 text-right font-medium"> </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t border-line odd:bg-white even:bg-[#fafafa]">
              <td className="px-2 py-1.5 align-top whitespace-nowrap">
                <span className="tabular-nums">{formatDay(item.at)}</span>
                <span className="ml-1 text-muted">{item.time}</span>
              </td>
              <td className="px-2 py-1.5">
                <History item={item} methods={methods} accounts={accounts} />
              </td>
              <td className="px-2 py-1.5 text-muted">{labelOf(accounts, item.accountId)}</td>
              <td className="px-2 py-1.5">
                <NfField item={item} onChange={setNf} />
              </td>
              <td className="px-2 py-1.5 text-right">
                <Amount item={item} />
              </td>
              <td className="px-2 py-1.5 text-right">
                <button type="button" onClick={() => openLaunch({ editId: item.id })} className="text-xs text-fg underline-offset-2 hover:underline">
                  Abrir
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NfField({ item, onChange }: { item: Movement; onChange: (id: string, nf: NfStatus) => void }) {
  if (item.direction !== "in" || item.nature === "transferencia") return <span className="text-xs text-muted">—</span>;
  return (
    <select value={item.nf} onChange={(event) => onChange(item.id, event.target.value as NfStatus)} className="h-6 border border-line bg-white px-1 text-[11px]" aria-label="Nota fiscal">
      <option value="nao">Não se aplica</option>
      <option value="pendente">Sem nota</option>
      <option value="emitida">Emitida</option>
    </select>
  );
}

function History({ item, methods, accounts }: { item: Movement; methods: Array<{ id: string; name: string }>; accounts: Array<{ id: string; name: string }> }) {
  const transfer = item.nature === "transferencia";
  return (
    <>
      <span className="block font-medium text-fg">{item.description}</span>
      <span className="mt-1 block text-xs text-muted">
        {transfer ? `De ${labelOf(accounts, item.accountId)} para ${labelOf(accounts, item.counterAccountId)}` : ""}
        {item.nature === "retirada" ? "Retirada de lucros · " : ""}
        {!transfer && item.party ? `${item.party} · ` : ""}
        {!transfer ? labelOf(methods, item.methodId) : ""}
      </span>
    </>
  );
}

function Amount({ item }: { item: Movement }) {
  const retirada = item.nature === "retirada";
  const transfer = item.nature === "transferencia";
  const positive = item.direction === "in";
  return (
    <span className={"block tabular-nums font-medium " + (positive ? "text-fg" : transfer || retirada ? "text-fg" : "text-clay")}>
      {transfer ? "↔" : positive ? "+" : "−"} {money(item.amount)}
    </span>
  );
}