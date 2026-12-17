import { useState } from 'react';
import { Wallet, ArrowRight } from 'lucide-react';
import { saveIdentity } from '../lib/identity';

export default function Welcome({ onDone }) {
  const [name, setName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name so friends know who paid.');
      return;
    }
    const identity = saveIdentity({ name, upiId });
    onDone(identity);
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 py-10 bg-gradient-to-b from-emerald-50 to-white">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto mb-4 shadow-md">
          <Wallet className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          BillBuddy
        </h1>
        <p className="text-slate-600 mt-2 text-sm">
          Log hostel expenses in 5 seconds, split fairly, and track monthly spending.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            Your Name *
          </label>
          <input
            type="text"
            placeholder="e.g. Maitrik"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
            autoFocus
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">
            UPI ID <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            placeholder="e.g. maitrik@okaxis"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <p className="text-xs text-slate-500 mt-1">
            Lets roommates pay you directly via GPay / PhonePe / Paytm.
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-600 font-medium">{error}</p>
        )}

        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 text-base transition"
        >
          Continue <ArrowRight className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
