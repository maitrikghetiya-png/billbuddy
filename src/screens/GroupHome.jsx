import { Plus, Share2, Trash2, CheckCircle2, Sparkles } from 'lucide-react';
import { formatINR, todayISO } from '../lib/constants';
import { confirmSettlement, deleteExpense } from '../lib/dataService';
import { buildWhatsAppLink, inviteMessage } from '../lib/whatsapp';

export default function GroupHome({
  group,
  members,
  expenses,
  settlements,
  myId,
  myNet,
  onAddExpense,
}) {
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));
  const today = todayISO();
  const loggedToday = expenses.some((e) => e.date === today);
  const isAfter8PM = new Date().getHours() >= 20;

  // Pending settlements waiting for ME to confirm
  const pendingForMe = settlements.filter(
    (s) => s.status === 'pending' && s.to === myId
  );

  return (
    <div className="p-4 space-y-4 pb-24">
      {/* Invite Code Bar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">Invite Code · {members.length}/7 members</p>
          <p className="text-xl font-mono font-extrabold tracking-widest">
            {group.inviteCode}
          </p>
        </div>
        <a
          href={buildWhatsAppLink(inviteMessage(group.name, group.inviteCode))}
          target="_blank"
          rel="noreferrer"
          className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5"
        >
          <Share2 className="w-4 h-4" /> Share on WhatsApp
        </a>
      </div>

      {/* 8 PM Daily Nudge */}
      {isAfter8PM && !loggedToday && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="text-sm font-semibold text-amber-900">
              Anything to add today?
            </p>
          </div>
          <button
            onClick={onAddExpense}
            className="text-xs font-bold bg-amber-600 text-white px-3 py-1.5 rounded-lg"
          >
            Log now
          </button>
        </div>
      )}

      {/* Pending Settlements to Confirm */}
      {pendingForMe.map((st) => {
        const payer = memberMap[st.from]?.name || 'Someone';
        return (
          <div
            key={st.id}
            className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 flex items-center justify-between gap-2"
          >
            <div className="text-sm">
              <p className="font-bold text-blue-900">
                {payer} paid you {formatINR(st.amount)}
              </p>
              <p className="text-xs text-blue-700 uppercase">
                via {st.method} · Tap to confirm
              </p>
            </div>
            <button
              onClick={() => confirmSettlement(group.id, st.id)}
              className="bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm
            </button>
          </div>
        );
      })}

      {/* Net Balance Card */}
      <div
        className={`rounded-2xl p-4 border ${
          myNet > 0
            ? 'bg-emerald-50 border-emerald-200'
            : myNet < 0
            ? 'bg-rose-50 border-rose-200'
            : 'bg-slate-50 border-slate-200'
        }`}
      >
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Your overall balance
        </p>
        {Math.abs(myNet) < 0.01 ? (
          <p className="text-2xl font-extrabold text-slate-800 mt-1">
            All settled up!
          </p>
        ) : myNet > 0 ? (
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            You are owed {formatINR(myNet)}
          </p>
        ) : (
          <p className="text-2xl font-extrabold text-rose-700 mt-1">
            You owe {formatINR(Math.abs(myNet))}
          </p>
        )}
      </div>

      {/* Big + Add Expense Button */}
      <button
        onClick={onAddExpense}
        className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-extrabold py-4 rounded-2xl shadow-md flex items-center justify-center gap-2 text-lg transition"
      >
        <Plus className="w-6 h-6" /> Add Expense
      </button>

      {/* Expense List */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Recent Expenses ({expenses.length})
        </h2>

        {expenses.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">
            No expenses yet. Tap <strong>+ Add Expense</strong> to log your first hostel bill!
          </div>
        ) : (
          expenses.map((exp) => {
            const payerName =
              exp.paidBy === myId
                ? 'You'
                : memberMap[exp.paidBy]?.name || 'Unknown';
            const myShare = exp.splits?.[myId] || 0;
            const shareText = Object.entries(exp.splits || {})
              .map(([uid, val]) => `${memberMap[uid]?.name || '?'}: ${formatINR(val)}`)
              .join(' · ');

            return (
              <div
                key={exp.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block text-[11px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md">
                      {exp.category}
                    </span>
                    <p className="font-bold text-slate-900 mt-1">
                      {exp.note || exp.category}
                    </p>
                    <p className="text-xs text-slate-500">
                      Paid by <span className="font-semibold">{payerName}</span> · {exp.date}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-extrabold text-slate-900">
                      {formatINR(exp.amount)}
                    </p>
                    {myShare > 0 && (
                      <p className="text-xs font-semibold text-slate-500">
                        Your share: {formatINR(myShare)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500 truncate pr-2">
                    {shareText}
                  </p>
                  {(exp.createdBy === myId || exp.paidBy === myId) && (
                    <button
                      onClick={() => deleteExpense(group.id, exp.id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      title="Delete expense"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
