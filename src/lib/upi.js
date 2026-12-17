import { round2 } from './constants';

/**
 * Builds a UPI deep link so the user's installed UPI app (GPay, PhonePe, Paytm)
 * opens with receiver, amount, and note pre-filled. BillBuddy never touches money.
 */
export function buildUpiLink({ upiId, name, amount, note = 'BillBuddy' }) {
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: name.trim(),
    am: round2(amount).toFixed(2),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}
