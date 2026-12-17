# BillBuddy — Hostel Expense Splitter

Log hostel expenses in 5 seconds, split them fairly (equal, exact, or percentage), see who owes whom, settle via UPI or cash, and track how this month's spending compares with last month.

**Live Demo:** https://billbuddy-omega-two.vercel.app

---

## Key Features

- **Zero-Friction Identity:** Enter your name (and optional UPI ID) once — saved in `localStorage`, no accounts required.
- **Hostel Groups (4–7 members):** Create a group with a 6-character invite code, share on WhatsApp, or join with a friend's code.
- **5-Second Expense Entry:** Only **Amount (₹)** is required. Defaults to today, last-used category, paid by you, split equally. Supports **Equal**, **Exact ₹**, and **Percent %** splits with live `Remaining` validation and exact paisa rounding.
- **Live Balances & Simplify Debts:** Real-time Firestore sync across phones, per-friend net balances, and a greedy **Simplify debts** view for the fewest payments.
- **UPI & Cash Settlements:** One-tap `upi://pay` deep link or **Paid in Cash** with receiver confirmation and **Remind on WhatsApp**.
- **Monthly Report:** Month-over-month category comparison (Recharts bar chart + table + plain-English insights), a **Load demo data** button, and WhatsApp summary sharing.
- **PWA & Alerts:** In-app activity feed, after-8-PM daily nudge banner, and installable PWA manifest for Android & iPhone.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Lucide Icons, Recharts
- **Database:** Firebase Firestore (real-time sync; demo-only open rules)
- **Hosting:** Vercel

---

## Local Development

```bash
npm install
npm run dev -- --host
```

To build for production:

```bash
npm run build
```

---

## GitHub Auto-Push Automation

This repo is configured to automatically push to `https://github.com/maitrikghetiya-png/billbuddy.git`:

- **Automatic on every commit:** `.git/hooks/post-commit` runs `git push -u origin main` whenever you commit.
- **One-command stage, commit & push:**
  ```bash
  npm run sync
  ```
  (or `bash scripts/auto-push.sh "your commit message"`).
