import { fromPaise, toPaise } from './constants';

/**
 * Net balance for each member in paise:
 *   + amount they paid for expenses
 *   - amount of their owed shares
 *   + confirmed settlements they PAID (reduces their debt / increases credit)
 *   - confirmed settlements they RECEIVED (reduces what others owe them)
 *
 * Positive net = group owes them. Negative net = they owe the group.
 * All nets across the group always sum to 0.
 */
export function computeNetBalances(members, expenses, settlements) {
  const netPaise = {};
  for (const m of members) {
    netPaise[m.id] = 0;
  }

  for (const exp of expenses) {
    const amountP = toPaise(exp.amount);
    if (netPaise[exp.paidBy] !== undefined) {
      netPaise[exp.paidBy] += amountP;
    }
    if (exp.splits) {
      for (const [uid, share] of Object.entries(exp.splits)) {
        if (netPaise[uid] !== undefined) {
          netPaise[uid] -= toPaise(share);
        }
      }
    }
  }

  for (const st of settlements) {
    if (st.status !== 'confirmed') continue;
    const p = toPaise(st.amount);
    if (netPaise[st.from] !== undefined) netPaise[st.from] += p;
    if (netPaise[st.to] !== undefined) netPaise[st.to] -= p;
  }

  const result = {};
  for (const [id, p] of Object.entries(netPaise)) {
    result[id] = fromPaise(p);
  }
  return result;
}

/**
 * Direct pairwise balances relative to `myId`.
 * Positive = friend owes you. Negative = you owe friend.
 */
export function computePairwiseBalances(myId, members, expenses, settlements) {
  const pairPaise = {};
  for (const m of members) {
    if (m.id !== myId) pairPaise[m.id] = 0;
  }

  for (const exp of expenses) {
    const splits = exp.splits || {};
    if (exp.paidBy === myId) {
      // Others owe me their share
      for (const [uid, share] of Object.entries(splits)) {
        if (uid !== myId && pairPaise[uid] !== undefined) {
          pairPaise[uid] += toPaise(share);
        }
      }
    } else if (splits[myId] && pairPaise[exp.paidBy] !== undefined) {
      // I owe the payer my share
      pairPaise[exp.paidBy] -= toPaise(splits[myId]);
    }
  }

  for (const st of settlements) {
    if (st.status !== 'confirmed') continue;
    const p = toPaise(st.amount);
    if (st.from === myId && pairPaise[st.to] !== undefined) {
      // I paid them -> reduces what I owe them (adds to pairPaise)
      pairPaise[st.to] += p;
    } else if (st.to === myId && pairPaise[st.from] !== undefined) {
      // They paid me -> reduces what they owe me (subtracts from pairPaise)
      pairPaise[st.from] -= p;
    }
  }

  return members
    .filter((m) => m.id !== myId)
    .map((m) => ({
      member: m,
      net: fromPaise(pairPaise[m.id] || 0),
    }))
    .sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
}

/**
 * Greedy debt simplification:
 * Matches the largest debtor with the largest creditor to produce the fewest payments.
 */
export function simplifyDebts(members, netBalances) {
  const memberMap = Object.fromEntries(members.map((m) => [m.id, m]));
  const creditors = [];
  const debtors = [];

  for (const m of members) {
    const p = toPaise(netBalances[m.id] || 0);
    if (p > 0) creditors.push({ id: m.id, paise: p });
    else if (p < 0) debtors.push({ id: m.id, paise: -p });
  }

  creditors.sort((a, b) => b.paise - a.paise);
  debtors.sort((a, b) => b.paise - a.paise);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const pay = Math.min(debtor.paise, creditor.paise);

    if (pay > 0) {
      transfers.push({
        from: memberMap[debtor.id],
        to: memberMap[creditor.id],
        amount: fromPaise(pay),
      });
    }

    debtor.paise -= pay;
    creditor.paise -= pay;
    if (debtor.paise === 0) i++;
    if (creditor.paise === 0) j++;
  }

  return transfers;
}
