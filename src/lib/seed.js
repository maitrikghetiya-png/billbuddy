import { currentYearMonth, prevYearMonth } from './constants';
import { computeEqualSplits } from './splits';

/**
 * Creates realistic demo members & expenses for THIS month and LAST month
 * so the Monthly Report comparison and Balances work immediately in a demo.
 */
export function buildDemoSeed(myId, myName) {
  const demoMembers = [
    { id: myId, name: myName, upiId: 'me@upi' },
    { id: 'demo_rahul', name: 'Rahul', upiId: 'rahul@okaxis' },
    { id: 'demo_aman', name: 'Aman', upiId: 'aman@ybl' },
    { id: 'demo_priya', name: 'Priya', upiId: 'priya@okicici' },
    { id: 'demo_kabir', name: 'Kabir', upiId: '' },
  ];

  const allIds = demoMembers.map((m) => m.id);
  const thisYM = currentYearMonth();
  const lastYM = prevYearMonth(thisYM);

  const rawExpenses = [
    // Last month
    {
      amount: 1600,
      category: 'Food Orders',
      note: 'Late night biryani & rolls',
      date: `${lastYM}-05`,
      paidBy: 'demo_rahul',
      splitWith: allIds,
    },
    {
      amount: 2500,
      category: 'Mess/Canteen',
      note: 'Canteen chai & snacks tab',
      date: `${lastYM}-12`,
      paidBy: myId,
      splitWith: allIds,
    },
    {
      amount: 1500,
      category: 'Groceries/Snacks',
      note: 'Maggi, coffee & biscuits',
      date: `${lastYM}-18`,
      paidBy: 'demo_aman',
      splitWith: allIds,
    },
    {
      amount: 1000,
      category: 'Laundry',
      note: 'Hostel dhobi monthly',
      date: `${lastYM}-24`,
      paidBy: 'demo_priya',
      splitWith: allIds,
    },

    // This month (Food Orders up, Groceries down, Trips new)
    {
      amount: 2200,
      category: 'Food Orders',
      note: 'Swiggy pizza night',
      date: `${thisYM}-03`,
      paidBy: myId,
      splitWith: allIds,
    },
    {
      amount: 900,
      category: 'Food Orders',
      note: 'Midnight momos (Kabir skipped)',
      date: `${thisYM}-10`,
      paidBy: 'demo_rahul',
      splitWith: [myId, 'demo_rahul', 'demo_aman', 'demo_priya'],
    },
    {
      amount: 2500,
      category: 'Mess/Canteen',
      note: 'Canteen monthly settle',
      date: `${thisYM}-11`,
      paidBy: 'demo_aman',
      splitWith: allIds,
    },
    {
      amount: 900,
      category: 'Groceries/Snacks',
      note: 'Fruits & cold drinks',
      date: `${thisYM}-14`,
      paidBy: myId,
      splitWith: allIds,
    },
    {
      amount: 1500,
      category: 'Trips',
      note: 'Auto & tickets to fort',
      date: `${thisYM}-15`,
      paidBy: 'demo_priya',
      splitWith: allIds,
    },
    {
      amount: 750,
      category: 'Laundry',
      note: 'Hostel dhobi',
      date: `${thisYM}-16`,
      paidBy: myId,
      splitWith: allIds,
    },
  ];

  const expenses = rawExpenses.map((e, idx) => ({
    id: `demo_exp_${idx + 1}`,
    amount: e.amount,
    category: e.category,
    note: e.note,
    date: e.date,
    paidBy: e.paidBy,
    splitType: 'equal',
    splits: computeEqualSplits(e.amount, e.splitWith, e.paidBy),
    createdBy: e.paidBy,
    createdAt: Date.now() - (rawExpenses.length - idx) * 60000,
  }));

  return { demoMembers, expenses };
}
