import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Share2, TrendingDown, TrendingUp } from 'lucide-react';
import {
  currentYearMonth,
  formatINR,
  formatMonthLabel,
} from '../lib/constants';
import { loadDemoDataIntoGroup } from '../lib/dataService';
import { buildMonthlyReport } from '../lib/report';
import { buildWhatsAppLink, monthlyReportMessage } from '../lib/whatsapp';

export default function Report({ group, expenses, myId, myName }) {
  const [month, setMonth] = useState(() => currentYearMonth());
  const [scope, setScope] = useState('me'); // 'me' | 'group'
  const [seeding, setSeeding] = useState(false);

  const report = useMemo(
    () => buildMonthlyReport(expenses, month, myId, scope),
    [expenses, month, myId, scope]
  );

  const chartData = useMemo(
    () =>
      report.rows
        .filter((r) => r.thisMonth > 0 || r.lastMonth > 0)
        .map((r) => ({
          name: r.category.split('/')[0].split(' ')[0],
          'Last Month': r.lastMonth,
          'This Month': r.thisMonth,
        })),
    [report.rows]
  );

  async function handleSeed() {
    setSeeding(true);
    try {
      await loadDemoDataIntoGroup(group.id, myId, myName);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="p-4 space-y-4 pb-24">
      {/* Controls */}
      <div className="flex items-center justify-between gap-2">
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
        />

        <div className="flex bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'me', label: 'My Share' },
            { id: 'group', label: 'Group' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setScope(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                scope === opt.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Total & Insights */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {formatMonthLabel(month)}
            </p>
            <p className="text-3xl font-extrabold text-slate-900 mt-0.5">
              {formatINR(report.total)}
            </p>
          </div>
          <p className="text-xs text-slate-500">
            Last month: <span className="font-bold">{formatINR(report.prevTotal)}</span>
          </p>
        </div>

        {report.insights.length > 0 && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
            {report.insights.map((line, i) => (
              <p key={i} className="text-xs font-semibold text-emerald-900">
                {line}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Chart */}
      {chartData.length > 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Category Comparison
          </h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 5, left: -18, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Last Month" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="This Month" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center text-sm text-slate-500">
          No expenses in {formatMonthLabel(month)} yet. Tap <strong>Load demo data</strong> below to preview a full 2-month comparison.
        </div>
      )}

      {/* Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase">
            <tr>
              <th className="text-left px-3 py-2.5">Category</th>
              <th className="text-right px-2 py-2.5">Last</th>
              <th className="text-right px-2 py-2.5">This</th>
              <th className="text-right px-3 py-2.5">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {report.rows.map((r) => (
              <tr key={r.category}>
                <td className="px-3 py-2.5 font-semibold text-slate-800">
                  {r.category}
                </td>
                <td className="px-2 py-2.5 text-right text-slate-500">
                  {formatINR(r.lastMonth)}
                </td>
                <td className="px-2 py-2.5 text-right font-bold text-slate-900">
                  {formatINR(r.thisMonth)}
                </td>
                <td className="px-3 py-2.5 text-right font-bold">
                  {r.change === 0 ? (
                    <span className="text-slate-400">—</span>
                  ) : r.isNew ? (
                    <span className="text-emerald-600">New</span>
                  ) : r.change > 0 ? (
                    <span className="text-rose-600 inline-flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3" />
                      {formatINR(r.change)}
                      {r.pctChange !== null ? ` (+${r.pctChange}%)` : ''}
                    </span>
                  ) : (
                    <span className="text-emerald-600 inline-flex items-center gap-0.5">
                      <TrendingDown className="w-3 h-3" />
                      {formatINR(Math.abs(r.change))}
                      {r.pctChange !== null ? ` (${r.pctChange}%)` : ''}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="bg-slate-900 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
        >
          <Database className="w-4 h-4" />
          {seeding ? 'Loading...' : 'Load demo data'}
        </button>

        <a
          href={buildWhatsAppLink(
            monthlyReportMessage(
              formatMonthLabel(month),
              report.total,
              report.insights
            )
          )}
          target="_blank"
          rel="noreferrer"
          className="bg-emerald-600 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
        >
          <Share2 className="w-4 h-4" /> Share on WhatsApp
        </a>
      </div>
    </div>
  );
}
