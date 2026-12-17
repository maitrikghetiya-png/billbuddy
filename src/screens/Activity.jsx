import { Bell, Receipt, ArrowLeftRight } from 'lucide-react';
import { formatINR } from '../lib/constants';

export default function Activity({ members, expenses, settlements, myId }) {
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

  const items = [
    ...expenses.map((e) => ({
      id: `e_${e.id}`,
      kind: 'expense',
      ts: e.createdAt || 0,
      date: e.date,
      raw: e,
    })),
    ...settlements.map((s) => ({
      id: `s_${s.id}`,
      kind: 'settlement',
      ts: s.createdAt || 0,
      date: s.date,
      raw: s,
    })),
  ].sort((a, b) => b.ts - a.ts);

  return (
    <div className="p-4 space-y-3 pb-24">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Activity Feed
      </h2>

      {items.length === 0 ? (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">
          <Bell className="w-6 h-6 mx-auto mb-2 text-slate-400" />
          No activity yet. Expenses and settlements will appear here.
        </div>
      ) : (
        items.map((item) => {
          if (item.kind === 'expense') {
            const e = item.raw;
            const payer =
              e.paidBy === myId ? 'You' : memberMap[e.paidBy]?.name || 'Someone';
            const myShare = e.splits?.[myId] || 0;
            const owedLine =
              e.paidBy === myId
                ? `you paid ${formatINR(e.amount)}`
                : myShare > 0
                ? `you owe ${formatINR(myShare)}`
                : 'not split with you';

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-start gap-3 shadow-sm"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-slate-900">
                    {payer} added {formatINR(e.amount)} {e.note || e.category}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {owedLine} · {e.date}
                  </p>
                </div>
              </div>
            );
          }

          const s = item.raw;
          const from = s.from === myId ? 'You' : memberMap[s.from]?.name || '?';
          const to = s.to === myId ? 'you' : memberMap[s.to]?.name || '?';
          return (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-start gap-3 shadow-sm"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-4 h-4" />
              </div>
              <div className="text-sm">
                <p className="font-semibold text-slate-900">
                  {from} paid {to} {formatINR(s.amount)} ({s.method.toUpperCase()})
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Status: {s.status} · {s.date}
                </p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
