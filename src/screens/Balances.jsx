import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  MessageCircle,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { formatINR, todayISO } from '../lib/constants';
import {
  computePairwiseBalances,
  simplifyDebts,
} from '../lib/balances';
import {
  addSettlement,
  confirmSettlement,
  updateMemberUpi,
} from '../lib/dataService';
import { buildUpiLink } from '../lib/upi';
import { buildWhatsAppLink, remindMessage } from '../lib/whatsapp';

export default function Balances({
  group,
  members,
  expenses,
  settlements,
  netBalances,
  myId,
}) {
  const [simplify, setSimplify] = useState(false);
  const [settlingTarget, setSettlingTarget] = useState(null); // { member, amount }
  const [upiInput, setUpiInput] = useState('');
  const [busy, setBusy] = useState(false);

  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));

  const pairwise = useMemo(
    () => computePairwiseBalances(myId, members, expenses, settlements),
    [myId, members, expenses, settlements]
  );

  const simplified = useMemo(
    () => simplifyDebts(members, netBalances),
    [members, netBalances]
  );

  const myNet = netBalances[myId] || 0;

  async function handleCashPay(toMember, amount) {
    setBusy(true);
    try {
      await addSettlement(group.id, {
        from: myId,
        to: toMember.id,
        amount,
        method: 'cash',
        date: todayISO(),
      });
      setSettlingTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpiPay(toMember, amount) {
    const upiId = (toMember.upiId || upiInput).trim();
    if (!upiId) return;
    setBusy(true);
    try {
      if (!toMember.upiId && upiInput.trim()) {
        await updateMemberUpi(group.id, toMember.id, upiId);
      }
      const url = buildUpiLink({
        upiId,
        name: toMember.name,
        amount,
        note: `BillBuddy - ${group.name}`,
      });
      // Open UPI app
      window.location.href = url;
      // Record pending settlement for receiver to confirm
      await addSettlement(group.id, {
        from: myId,
        to: toMember.id,
        amount,
        method: 'upi',
        date: todayISO(),
      });
      setSettlingTarget(null);
      setUpiInput('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 space-y-4 pb-24">
      {/* Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Net Balance
          </p>
          <p
            className={`text-2xl font-extrabold mt-0.5 ${
              myNet > 0
                ? 'text-emerald-600'
                : myNet < 0
                ? 'text-rose-600'
                : 'text-slate-800'
            }`}
          >
            {Math.abs(myNet) < 0.01
              ? '₹0 (Settled)'
              : myNet > 0
              ? `+${formatINR(myNet)}`
              : formatINR(myNet)}
          </p>
        </div>

        <button
          onClick={() => setSimplify((v) => !v)}
          className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
            simplify
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-slate-50 text-slate-700 border-slate-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          {simplify ? 'Simplified' : 'Simplify debts'}
        </button>
      </div>

      {/* Main List */}
      {!simplify ? (
        <div className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Per Friend
          </h2>
          {pairwise.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">
              No other members in this group yet. Share the invite code!
            </div>
          ) : (
            pairwise.map(({ member, net }) => {
              const settled = Math.abs(net) < 0.01;
              return (
                <div
                  key={member.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-slate-900">{member.name}</p>
                    {settled ? (
                      <p className="text-xs text-slate-500">Settled up</p>
                    ) : net > 0 ? (
                      <p className="text-sm font-bold text-emerald-600">
                        Owes you {formatINR(net)}
                      </p>
                    ) : (
                      <p className="text-sm font-bold text-rose-600">
                        You owe {formatINR(Math.abs(net))}
                      </p>
                    )}
                  </div>

                  {!settled && net < 0 && (
                    <button
                      onClick={() => {
                        setSettlingTarget({ member, amount: Math.abs(net) });
                        setUpiInput(member.upiId || '');
                      }}
                      className="bg-slate-900 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shrink-0"
                    >
                      Settle Up
                    </button>
                  )}

                  {!settled && net > 0 && (
                    <a
                      href={buildWhatsAppLink(remindMessage(net, group.name))}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-3 py-2.5 rounded-xl flex items-center gap-1.5 shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Remind
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Fewest Payments Needed ({simplified.length})
          </h2>
          {simplified.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">
              Everyone is settled up!
            </div>
          ) : (
            simplified.map((t, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <span>{t.from.id === myId ? 'You' : t.from.name}</span>
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                  <span>{t.to.id === myId ? 'You' : t.to.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-emerald-700">
                    {formatINR(t.amount)}
                  </span>
                  {t.from.id === myId && (
                    <button
                      onClick={() => {
                        setSettlingTarget({ member: t.to, amount: t.amount });
                        setUpiInput(t.to.upiId || '');
                      }}
                      className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                    >
                      Pay
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Settlement History */}
      {settlements.length > 0 && (
        <div className="space-y-2 pt-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Settlements
          </h2>
          {settlements.map((st) => {
            const fromName =
              st.from === myId ? 'You' : memberMap[st.from]?.name || '?';
            const toName =
              st.to === myId ? 'You' : memberMap[st.to]?.name || '?';
            return (
              <div
                key={st.id}
                className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-slate-800">
                    {fromName} → {toName} · {formatINR(st.amount)}
                  </p>
                  <p className="text-slate-500 uppercase">
                    {st.method} · {st.date} ·{' '}
                    <span
                      className={
                        st.status === 'confirmed'
                          ? 'text-emerald-600 font-bold'
                          : 'text-amber-600 font-bold'
                      }
                    >
                      {st.status}
                    </span>
                  </p>
                </div>
                {st.status === 'pending' && st.to === myId && (
                  <button
                    onClick={() => confirmSettlement(group.id, st.id)}
                    className="bg-blue-600 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Settle Up Bottom Sheet */}
      {settlingTarget && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-white w-full max-w-[420px] rounded-t-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Pay {settlingTarget.member.name} {formatINR(settlingTarget.amount)}
              </h3>
              <button
                onClick={() => setSettlingTarget(null)}
                className="text-sm font-semibold text-slate-500"
              >
                Cancel
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-slate-500">
                {settlingTarget.member.name}'s UPI ID
              </label>
              <input
                type="text"
                placeholder="e.g. rahul@okaxis"
                value={upiInput}
                onChange={(e) => setUpiInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                disabled={busy || !upiInput.trim()}
                onClick={() =>
                  handleUpiPay(settlingTarget.member, settlingTarget.amount)
                }
                className="bg-emerald-600 disabled:opacity-40 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm"
              >
                <Smartphone className="w-4 h-4" /> Pay by UPI
              </button>

              <button
                disabled={busy}
                onClick={() =>
                  handleCashPay(settlingTarget.member, settlingTarget.amount)
                }
                className="bg-slate-900 disabled:opacity-40 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm"
              >
                <Banknote className="w-4 h-4" /> Paid in Cash
              </button>
            </div>
            <p className="text-[11px] text-slate-500 text-center">
              Payments are recorded as pending until {settlingTarget.member.name} taps Confirm.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
