// Exact category order requested for hostel students
export const CATEGORIES = [
  'Food Orders',
  'Mess/Canteen',
  'Groceries/Snacks',
  'Trips',
  'Laundry',
  'Stationery',
  'Other',
];

export const MAX_GROUP_MEMBERS = 7;

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function toPaise(rupees) {
  return Math.round(Number(rupees || 0) * 100);
}

export function fromPaise(paise) {
  return round2(paise / 100);
}

export function formatINR(amount) {
  const num = round2(amount || 0);
  const abs = Math.abs(num);
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${num < 0 ? '-' : ''}₹${formatted}`;
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentYearMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function prevYearMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
