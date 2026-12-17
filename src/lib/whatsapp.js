import { formatINR } from './constants';

export function buildWhatsAppLink(message) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function inviteMessage(groupName, inviteCode) {
  return `Join our hostel group "${groupName}" on BillBuddy! Use invite code: ${inviteCode}`;
}

export function remindMessage(amount, groupName) {
  return `Hey! Friendly reminder: you owe me ${formatINR(amount)} in "${groupName}" on BillBuddy.`;
}

export function monthlyReportMessage(monthLabel, total, insights) {
  const lines = [
    `BillBuddy Monthly Report — ${monthLabel}`,
    `Total spent: ${formatINR(total)}`,
    ...insights,
  ];
  return lines.join('\n');
}
