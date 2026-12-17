import { fromPaise, toPaise } from './constants';

/**
 * Equal split: divides paise evenly and puts any leftover paisa on the payer
 * (if included in memberIds) or the first selected member, so shares always
 * sum to the exact expense amount.
 */
export function computeEqualSplits(amount, memberIds, payerId) {
  const totalPaise = toPaise(amount);
  const count = memberIds.length;
  if (count === 0 || totalPaise <= 0) return {};

  const base = Math.floor(totalPaise / count);
  let remainder = totalPaise - base * count;

  const recipientForRemainder = memberIds.includes(payerId)
    ? payerId
    : memberIds[0];

  const splits = {};
  for (const id of memberIds) {
    let share = base;
    if (id === recipientForRemainder && remainder > 0) {
      share += remainder;
      remainder = 0;
    }
    splits[id] = fromPaise(share);
  }
  return splits;
}

/**
 * Percentage split: converts each member's % to paise and assigns any
 * rounding difference to the payer (or first non-zero member).
 */
export function computePercentSplits(amount, percentsByMember, payerId) {
  const totalPaise = toPaise(amount);
  const entries = Object.entries(percentsByMember).filter(([, p]) => Number(p) > 0);
  if (entries.length === 0 || totalPaise <= 0) return {};

  const splitsPaise = {};
  let allocated = 0;

  for (const [id, pct] of entries) {
    const share = Math.round((totalPaise * Number(pct)) / 100);
    splitsPaise[id] = share;
    allocated += share;
  }

  const diff = totalPaise - allocated;
  if (diff !== 0) {
    const target = splitsPaise[payerId] !== undefined ? payerId : entries[0][0];
    splitsPaise[target] += diff;
  }

  const splits = {};
  for (const [id, p] of Object.entries(splitsPaise)) {
    splits[id] = fromPaise(p);
  }
  return splits;
}

/**
 * Returns remaining rupees (positive = under-allocated, negative = over-allocated).
 */
export function getExactRemaining(amount, exactByMember) {
  const totalPaise = toPaise(amount);
  let sumPaise = 0;
  for (const val of Object.values(exactByMember)) {
    sumPaise += toPaise(val);
  }
  return fromPaise(totalPaise - sumPaise);
}

/**
 * Returns remaining percentage (100 - sum of percentages).
 */
export function getPercentRemaining(percentsByMember) {
  let sum = 0;
  for (const val of Object.values(percentsByMember)) {
    sum += Number(val || 0);
  }
  return Math.round((100 - sum) * 100) / 100;
}
