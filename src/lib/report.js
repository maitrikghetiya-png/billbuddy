import {
  CATEGORIES,
  formatINR,
  fromPaise,
  prevYearMonth,
  toPaise,
} from './constants';

/**
 * Builds monthly category totals and compares `yearMonth` against the previous month.
 * scope: 'me' (my share of each expense) | 'group' (full expense amount)
 */
export function buildMonthlyReport(expenses, yearMonth, myId, scope = 'me') {
  const prevMonth = prevYearMonth(yearMonth);

  const thisPaise = {};
  const prevPaise = {};
  for (const cat of CATEGORIES) {
    thisPaise[cat] = 0;
    prevPaise[cat] = 0;
  }

  for (const exp of expenses) {
    const ym = (exp.date || '').slice(0, 7);
    if (ym !== yearMonth && ym !== prevMonth) continue;

    const cat = CATEGORIES.includes(exp.category) ? exp.category : 'Other';
    const valueRupees =
      scope === 'me' ? Number(exp.splits?.[myId] || 0) : Number(exp.amount || 0);
    const p = toPaise(valueRupees);

    if (ym === yearMonth) thisPaise[cat] += p;
    else prevPaise[cat] += p;
  }

  let totalThisP = 0;
  let totalPrevP = 0;

  const rows = CATEGORIES.map((category) => {
    const cur = thisPaise[category];
    const prev = prevPaise[category];
    totalThisP += cur;
    totalPrevP += prev;

    const diffP = cur - prev;
    let pctChange = null;
    if (prev > 0) {
      pctChange = Math.round((diffP / prev) * 100);
    }

    return {
      category,
      thisMonth: fromPaise(cur),
      lastMonth: fromPaise(prev),
      change: fromPaise(diffP),
      pctChange,
      isNew: prev === 0 && cur > 0,
    };
  });

  // Generate plain-English insight sentences for top changes
  const activeChanges = rows
    .filter((r) => r.change !== 0)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));

  const insights = [];
  const topUp = activeChanges.find((r) => r.change > 0 && !r.isNew);
  const topDown = activeChanges.find((r) => r.change < 0);

  if (topUp && topDown) {
    insights.push(
      `You spent ${formatINR(topUp.change)} more on ${topUp.category} this month and ${formatINR(Math.abs(topDown.change))} less on ${topDown.category}.`
    );
  } else if (topUp) {
    insights.push(
      `You spent ${formatINR(topUp.change)} more on ${topUp.category} this month.`
    );
  } else if (topDown) {
    insights.push(
      `You spent ${formatINR(Math.abs(topDown.change))} less on ${topDown.category} this month.`
    );
  }

  const newCats = rows.filter((r) => r.isNew);
  if (newCats.length > 0 && insights.length < 2) {
    insights.push(
      `${newCats[0].category} is new this month (${formatINR(newCats[0].thisMonth)}).`
    );
  }

  if (insights.length === 0 && totalThisP > 0) {
    insights.push('Your spending is identical to last month across all categories.');
  }

  return {
    total: fromPaise(totalThisP),
    prevTotal: fromPaise(totalPrevP),
    rows,
    insights,
  };
}
