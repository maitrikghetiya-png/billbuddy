import { useMemo, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { CATEGORIES, formatINR, todayISO } from '../lib/constants';
import { addExpense } from '../lib/dataService';
import { getLastCategory, saveLastCategory } from '../lib/identity';
import {
  computeEqualSplits,
  computePercentSplits,
  getExactRemaining,
  getPercentRemaining,
} from '../lib/splits';

export default function AddExpense({ groupId, members, myId, onClose }) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(() => getLastCategory());
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => todayISO());
  const [paidBy, setPaidBy] = useState(myId);
  const [splitWith, setSplitWith] = useState(() => members.map((m) => m.id));
  const [splitType, setSplitType] = useState('equal'); // 'equal' | 'exact' | 'percent'
  const [exactValues, setExactValues] = useState({});
  const [percentValues, setPercentValues] = useState({});
  const [saving, setSaving] = useState(false);

  const numAmount = Number(amount || 0);

  function toggleMember(id) {
    setSplitWith((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  // Live remaining check for exact and percent splits
  const exactRemaining = useMemo(() => {
    const active = {};
    for (const id of splitWith) active[id] = exactValues[id] || 0;
    return getExactRemaining(numAmount, active);
  }, [numAmount, splitWith, exactValues]);

  const percentRemaining = useMemo(() => {
    const active = {};
    for (const id of splitWith) active[id] = percentValues[id] || 0;
    return getPercentRemaining(active);
  }, [splitWith, percentValues]);

  const canSave = useMemo(() => {
    if (numAmount <= 0 || splitWith.length === 0) return false;
    if (splitType === 'exact') return Math.abs(exactRemaining) < 0.01;
    if (splitType === 'percent') return Math.abs(percentRemaining) < 0.01;
    return true;
  }, [numAmount, splitWith, splitType, exactRemaining, percentRemaining]);

  const equalPreview = useMemo(() => {
    if (numAmount <= 0 || splitWith.length === 0) return {};
    return computeEqualSplits(numAmount, splitWith, paidBy);
  }, [numAmount, splitWith, paidBy]);

  async function handleSave(e) {
    e.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    try {
      let splits = {};
      if (splitType === 'equal') {
        splits = computeEqualSplits(numAmount, splitWith, paidBy);
      } else if (splitType === 'exact') {
        for (const id of splitWith) {
          const v = Number(exactValues[id] || 0);
          if (v > 0) splits[id] = Math.round(v * 100) / 100;
        }
      } else {
        const activePct = {};
        for (const id of splitWith) activePct[id] = percentValues[id] || 0;
        splits = computePercentSplits(numAmount, activePct, paidBy);
      }

      saveLastCategory(category);
      await addExpense(groupId, {
        amount: Math.round(numAmount * 100) / 100,
        category,
        note: note.trim(),
        date,
        paidBy,
        splitType,
        splits,
        createdBy: myId,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-3 sticky top-0 bg-white z-10">
        <button
          type="button"
          onClick={onClose}
          className="p-2 -ml-2 rounded-full hover:bg-slate-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900">Add Expense</h1>
      </div>

      <form onSubmit={handleSave} className="p-5 space-y-5 flex-1">
        {/* Big Amount Input */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center">
          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
            Amount (₹) *
          </label>
          <div className="flex items-center justify-center gap-1">
            <span className="text-3xl font-extrabold text-emerald-700">₹</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-40 text-center text-4xl font-extrabold bg-transparent text-slate-900 focus:outline-none"
              autoFocus
            />
          </div>
        </div>

        {/* Category Chips */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Category
          </label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Note & Date */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Note (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Dinner, Chai"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Paid By */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Paid by
          </label>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaidBy(m.id)}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold border ${
                  paidBy === m.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {m.id === myId ? `${m.name} (You)` : m.name}
              </button>
            ))}
          </div>
        </div>

        {/* Split Type */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Split type
            </label>
            {splitType === 'exact' && numAmount > 0 && (
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  Math.abs(exactRemaining) < 0.01
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                Remaining: {formatINR(exactRemaining)}
              </span>
            )}
            {splitType === 'percent' && (
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  Math.abs(percentRemaining) < 0.01
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                Remaining: {percentRemaining}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'equal', label: 'Equal' },
              { id: 'exact', label: 'Exact ₹' },
              { id: 'percent', label: 'Percent %' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSplitType(t.id)}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  splitType === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split With Members */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
            Split with ({splitWith.length} selected)
          </label>
          {members.map((m) => {
            const checked = splitWith.includes(m.id);
            return (
              <div
                key={m.id}
                className={`flex items-center justify-between p-3 rounded-xl border ${
                  checked ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50 opacity-60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleMember(m.id)}
                  className="flex items-center gap-3 flex-1 text-left"
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className="font-semibold text-sm text-slate-800">
                    {m.id === myId ? `${m.name} (You)` : m.name}
                  </span>
                </button>

                {checked && splitType === 'equal' && (
                  <span className="text-sm font-bold text-slate-700">
                    {numAmount > 0 ? formatINR(equalPreview[m.id] || 0) : '₹0'}
                  </span>
                )}

                {checked && splitType === 'exact' && (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-slate-500">₹</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="0"
                      value={exactValues[m.id] ?? ''}
                      onChange={(e) =>
                        setExactValues((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                      className="w-24 text-right rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-semibold"
                    />
                  </div>
                )}

                {checked && splitType === 'percent' && (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="0"
                      max="100"
                      placeholder="0"
                      value={percentValues[m.id] ?? ''}
                      onChange={(e) =>
                        setPercentValues((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                      className="w-20 text-right rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-semibold"
                    />
                    <span className="text-xs text-slate-500">%</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={!canSave || saving}
          className="w-full bg-emerald-600 disabled:bg-slate-300 text-white font-bold py-4 rounded-2xl text-base shadow-sm active:scale-[0.99] transition"
        >
          {saving ? 'Saving...' : 'Save Expense'}
        </button>
      </form>
    </div>
  );
}
