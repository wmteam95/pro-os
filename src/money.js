import { update, uid, today, dkey, parse, addDays } from './store.js';

export const fmt = (n) => Math.round(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ');
export const toUZS = (p, rate) => (p.currency === 'USD' ? p.amount * rate : p.amount);

// Google Sheets "To'lovlar kuzatuvchisi" jadvalidan bir martalik import
export const daysLeft = (p, t = today()) => Math.round((parse(p.nextDate) - t) / 864e5);

export function shiftDate(k, period, dir = 1) {
  const d = parse(k);
  const day = d.getDate();
  const n = period === 'year' ? new Date(d.getFullYear() + dir, d.getMonth(), 1) : new Date(d.getFullYear(), d.getMonth() + dir, 1);
  const last = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
  n.setDate(Math.min(day, last));
  return dkey(n);
}

const PAY_CAT = 'To‘lovlar';

export function markPaid(id) {
  update((s) => {
    const p = s.payments.find((x) => x.id === id);
    if (!p) return;
    const amt = Math.round(toUZS(p, s.settings.usdRate));
    let cat = p.catId && s.cats.find((c) => c.id === p.catId);
    if (!cat) cat = s.cats.find((c) => c.name === PAY_CAT);
    if (!cat) { cat = { id: uid(), name: PAY_CAT, color: '#A9A6F2', icon: 'receipt' }; s.cats.push(cat); }
    const eid = uid();
    s.expenses.push({ id: eid, date: dkey(today()), amount: amt, catId: cat.id, note: p.name, payId: p.id });
    p.history = [...(p.history || []), { date: dkey(today()), due: p.nextDate, amount: amt, expenseId: eid }];
    p.nextDate = shiftDate(p.nextDate, p.period, 1);
  });
}

export function undoPaid(id) {
  update((s) => {
    const p = s.payments.find((x) => x.id === id);
    const h = p?.history?.[p.history.length - 1];
    if (!h) return;
    s.expenses = s.expenses.filter((e) => e.id !== h.expenseId);
    p.nextDate = h.due;
    p.history = p.history.slice(0, -1);
  });
}

// Davr bo'yicha xarajatlar: Kun / Hafta / Oy
export function periodRange(kind, anchor) {
  if (kind === 'day') return [anchor, anchor];
  if (kind === 'week') { const s = addDays(anchor, -((anchor.getDay() + 6) % 7)); return [s, addDays(s, 6)]; }
  return [new Date(anchor.getFullYear(), anchor.getMonth(), 1), new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)];
}

export function shiftAnchor(kind, anchor, dir) {
  if (kind === 'day') return addDays(anchor, dir);
  if (kind === 'week') return addDays(anchor, 7 * dir);
  return new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
}

export function sumRange(expenses, a, b) {
  const ak = dkey(a), bk = dkey(b);
  return expenses.filter((e) => e.date >= ak && e.date <= bk);
}

// Shu oyda to'lanadigan summa
export function monthDue(s, t = today()) {
  const mk = dkey(t).slice(0, 7);
  let total = 0, req = 0, opt = 0;
  for (const p of s.payments) {
    if (!p.active) continue;
    // shu oyda hali to'lanmaganlar + shu oyda to'langanlar
    const due = p.nextDate.slice(0, 7) === mk || p.nextDate < dkey(t);
    const paid = (p.history || []).filter((h) => h.due.slice(0, 7) === mk);
    for (const h of paid) { total += h.amount; p.required ? (req += h.amount) : (opt += h.amount); }
    if (due) { const v = toUZS(p, s.settings.usdRate); total += v; p.required ? (req += v) : (opt += v); }
  }
  const paidAmt = s.payments.flatMap((p) => p.history || []).filter((h) => h.due.slice(0, 7) === mk).reduce((x, h) => x + h.amount, 0);
  return { total, req, opt, paid: paidAmt };
}
