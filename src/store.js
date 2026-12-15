import { Preferences } from '@capacitor/preferences';
import { useEffect, useState } from 'preact/hooks';

// ---------- sana yordamchilari ----------
export const pad = (n) => String(n).padStart(2, '0');
export const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const wday = (d) => (d.getDay() + 6) % 7; // Du=0 ... Ya=6
export const weekStart = (d) => addDays(d, -wday(d));
export function isoWeek(d) {
  const t = addDays(d, 3 - wday(d));
  const y = t.getFullYear();
  const j = new Date(y, 0, 4);
  return { y, w: 1 + Math.round(((t - j) / 864e5 - 3 + wday(j)) / 7) };
}
export const weekKey = (d) => { const { y, w } = isoWeek(d); return `${y}-W${pad(w)}`; };
export const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const WD = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
export const WDL = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const MONC = MON.map((m) => m[0].toUpperCase() + m.slice(1));
// Sana formati hamma joyda: kun.oy.yil
export const fmtD = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
export const fmtK = (k) => (k ? k.split('-').reverse().join('.') : '');
export const fmtDay = (d) => `${WDL[wday(d)]}, ${fmtD(d)}`;
export const fmtShort = fmtD;

export const COLORS = ['#F2D36B', '#F4A08A', '#A8D8A0', '#6CB8F5', '#F28BA8', '#A9A6F2', '#E4E4E7', '#7CC4FA'];
export const PRI = {
  A: { title: 'MUHIM', label: 'Muhim', w: 3, dot: '#F5B642' },
  B: { title: 'O‘RTA', label: 'O‘rta', w: 2, dot: '#6CB8F5' },
  C: { title: 'PAST', label: 'Past', w: 1, dot: '#8C8D95' },
};
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// ---------- boshlang'ich ma'lumot ----------
function seed() {
  return {
    v: 1,
    habits: [],
    checks: {},
    goals: [],
    todos: {},
    tasks: [],
    books: [],
    focus: [],
    cats: [],
    expenses: [],
    payments: [],
    settings: { eveningTime: '21:00', eveningOn: true, weeklyOn: true, yearGoal: 24, cards: [], ui: { t: true, b: false, g: false, hA: true, hB: true, hC: true, done: {} }, usdRate: 12063.54, monthLimit: 0, payRemindTime: '10:00', theme: 'dark', textSize: 'm', timerFont: 'digital', timerColor: '#ECECEE', timerSeconds: true, focusWork: 25, focusBreak: 5, focusCount: 4, autoBackup: true, lastBackup: '' },
  };
}

// ---------- store ----------
const KEY = 'odat-state-v1';
let state = null;
const subs = new Set();
let saveTimer = null;

export async function loadState() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    state = value ? migrate(JSON.parse(value)) : seed();
  } catch (e) {
    state = seed();
  }
  if (!state) state = seed();
  persist();
  return state;
}

export function migrate(s) {
  if (!s || !Array.isArray(s.habits)) return null;
  const base = seed();
  const out = { ...base, ...s, settings: { ...base.settings, ...(s.settings || {}) }, checks: s.checks || {}, goals: s.goals || [], todos: s.todos || {},
    cats: s.cats || [], expenses: s.expenses || [], payments: s.payments || base.payments, tasks: s.tasks || [], books: s.books || [], focus: s.focus || [] };
  // v1.2: eski "Ertaga" ro'yxatlari -> vazifalar
  if (!s.tasks) {
    for (const k in out.todos) for (const x of out.todos[k]) out.tasks.push({ id: x.id || uid(), text: x.text, date: k, time: x.time || '', star: !!x.star, done: !!x.done, doneAt: x.done ? k : null, moves: [], createdAt: k });
    out.todos = {};
  }
  // v1.2: qo'lda muzlatishlar endi avtomatik hisoblanadi
  for (const k in out.checks) { for (const id in out.checks[k]) if (out.checks[k][id] !== 'd') delete out.checks[k][id]; if (!Object.keys(out.checks[k]).length) delete out.checks[k]; }
  delete out.settings.freezePerWeek;
  // v1.4: kategoriyalarga ikonka, to'lovlarda xarajat kategoriyasi va kartalar ro'yxati
  for (const c of out.cats) if (!c.icon) c.icon = guessIcon(c.name);
  if (!(s.settings && s.settings.cards)) out.settings.cards = [...new Set(out.payments.map((p) => (p.card || '').trim()).filter(Boolean))];
  if (!out.settings.ui) out.settings.ui = { t: true, b: false, g: false, hA: true, hB: true, hC: true, done: {} };
  return out;
}

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => Preferences.set({ key: KEY, value: JSON.stringify(state) }), 250);
}

export const getState = () => state;

export function update(fn) {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  persist();
  subs.forEach((f) => f(state));
}

export function replaceState(s) {
  state = s;
  persist();
  subs.forEach((f) => f(state));
}

export function useStore() {
  const [s, set] = useState(state);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return s;
}

// ---------- habit hisoblari ----------
export const isSched = (h, d) => (h.days || ALL_DAYS).includes(wday(d));
export const isDone = (s, h, d) => s.checks[dkey(d)]?.[h.id] === 'd';

function minDate(s, h) {
  let m = h.createdAt;
  for (const k in s.checks) if (s.checks[k][h.id] && k < m) m = k;
  return parse(m);
}

// Avtomatik muzlatish: habit boshlangan (kamida 3 ta galochka) va oldingi rejadagi kun bajarilgan bo'lsa,
// oyda birinchi o'tkazib yuborilgan kun kechiriladi. Ketma-ket ikkinchi o'tkazib yuborish kechirilmaydi.
export const FREEZE_MIN_DONE = 3;
export function frozenSet(s, h, t = today()) {
  const fz = new Set();
  const used = new Set();
  let doneCount = 0, prevDone = false;
  for (let d = minDate(s, h); d < t; d = addDays(d, 1)) {
    if (!isSched(h, d)) continue;
    if (isDone(s, h, d)) { doneCount++; prevDone = true; continue; }
    const mk = monthKey(d);
    if (prevDone && doneCount >= FREEZE_MIN_DONE && !used.has(mk)) { used.add(mk); fz.add(dkey(d)); }
    prevDone = false;
  }
  return fz;
}

// 'd' bajarildi, 'f' muzlatildi (avtomatik), null — bajarilmadi
export const cellState = (s, h, d, fz) => (isDone(s, h, d) ? 'd' : (fz || frozenSet(s, h)).has(dkey(d)) ? 'f' : null);

export function habitStats(s, h, t = today()) {
  const fz = frozenSet(s, h, t);
  const st = (d) => cellState(s, h, d, fz);
  const start = minDate(s, h);
  let cur = 0;
  let d = new Date(t);
  if (isSched(h, d) && !st(d)) d = addDays(d, -1);
  while (d >= start) {
    if (isSched(h, d)) {
      const v = st(d);
      if (v === 'd') cur++;
      else if (v !== 'f') break;
    }
    d = addDays(d, -1);
  }
  let best = 0, run = 0, total = 0;
  for (d = new Date(start); d <= t; d = addDays(d, 1)) {
    if (!isSched(h, d)) continue;
    const v = st(d);
    if (v === 'd') { run++; total++; best = Math.max(best, run); }
    else if (v !== 'f' && dkey(d) !== dkey(t)) run = 0;
  }
  let sch = 0, done = 0;
  for (let i = 0; i < 30; i++) {
    const x = addDays(t, -i);
    if (x < start) break;
    if (!isSched(h, x)) continue;
    const v = st(x);
    if ((i === 0 && !v) || v === 'f') continue;
    sch++;
    if (v === 'd') done++;
  }
  const freezeLeft = ![...fz].some((k) => k.startsWith(monthKey(t)));
  return { cur, best, total, rate: sch ? Math.round((done / sch) * 100) : 0, fz, freezeLeft };
}

// Hafta (yoki istalgan davr) bo'yicha habitlar bajarilishi
export function habitRate(s, h, from, to, t = today()) {
  const fz = frozenSet(s, h, t);
  let sch = 0, done = 0;
  const st0 = minDate(s, h);
  for (let d = new Date(from); d <= to && d <= t; d = addDays(d, 1)) {
    if (!isSched(h, d) || d < st0) continue;
    const v = cellState(s, h, d, fz);
    if (v === 'f' || (dkey(d) === dkey(t) && !v)) continue;
    sch++; if (v === 'd') done++;
  }
  return { sch, done, p: sch ? Math.round((done / sch) * 100) : null };
}

export function setCell(h, d, v) {
  update((s) => {
    const k = dkey(d);
    s.checks[k] = s.checks[k] || {};
    if (v) s.checks[k][h.id] = v; else delete s.checks[k][h.id];
    if (!Object.keys(s.checks[k]).length) delete s.checks[k];
  });
}

export function dayScore(s, d) {
  let max = 0, pts = 0, done = 0, plan = 0, topDone = 0, topAll = 0;
  for (const h of s.habits) {
    if (h.archived || !isSched(h, d)) continue;
    const w = PRI[h.priority].w;
    const v = isDone(s, h, d) ? 'd' : null;
    plan++; max += w;
    if (h.priority === 'A') topAll++;
    if (v === 'd') { done++; pts += w; if (h.priority === 'A') topDone++; }
  }
  return { done, plan, topDone, topAll, score: max ? Math.round((pts / max) * 100) : 0 };
}

// ---------- maqsadlar ----------
export function periodDays(period, pkey) {
  if (period === 'week') {
    const [y, w] = pkey.split('-W').map(Number);
    const j = new Date(y, 0, 4);
    const start = addDays(weekStart(j), (w - 1) * 7);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  const [y, m] = pkey.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => new Date(y, m - 1, i + 1));
}

export function shiftKey(period, pkey, dir) {
  const days = periodDays(period, pkey);
  if (period === 'week') return weekKey(addDays(days[0], 7 * dir));
  const f = days[0];
  return monthKey(new Date(f.getFullYear(), f.getMonth() + dir, 1));
}

export function goalProgress(g, t = today()) {
  const days = periodDays(g.period, g.pkey);
  const tk = dkey(t);
  if (g.kind === 'count') return { n: g.marks.length, of: g.target, label: `${g.marks.length}/${g.target}`, ok: g.marks.length >= g.target };
  const elapsed = days.filter((d) => dkey(d) <= tk).length;
  const broken = g.marks.length;
  return { n: elapsed - broken, of: days.length, label: `${Math.max(0, elapsed - broken)}/${days.length}`, ok: broken === 0, broken };
}

export function toggleGoalMark(id, d) {
  const k = dkey(d);
  update((s) => {
    const g = s.goals.find((x) => x.id === id);
    if (!g) return;
    g.marks = g.marks.includes(k) ? g.marks.filter((x) => x !== k) : [...g.marks, k].sort();
  });
}

export function copyGoalsToNext(period, pkey) {
  const next = shiftKey(period, pkey, 1);
  let n = 0;
  update((s) => {
    const have = new Set(s.goals.filter((g) => g.period === period && g.pkey === next).map((g) => g.name));
    for (const g of s.goals.filter((x) => x.period === period && x.pkey === pkey)) {
      if (have.has(g.name)) continue;
      s.goals.push({ ...g, id: uid(), pkey: next, marks: [] });
      n++;
    }
  });
  return { next, n };
}

// ---------- vazifalar (todo) ----------
export function sortTodos(list) {
  return [...list].sort((a, b) => (b.star - a.star) || ((a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : 0));
}

// ---------- vazifalar ----------
// Bajarilmagan, sanasi o'tgan vazifalar bugunga ko'chadi (har ko'chish hisoblanadi)
export function rollTasks() {
  const tk = dkey(today());
  if (!state.tasks.some((x) => !x.done && x.date && x.date < tk)) return;
  update((s) => { for (const x of s.tasks) if (!x.done && x.date && x.date < tk) { x.moves = [...(x.moves || []), tk]; x.date = tk; } });
}

export function addTask(text, date, extra = {}) {
  const v = text.trim();
  if (!v) return;
  update((s) => { s.tasks.push({ id: uid(), text: v, date, time: '', star: false, done: false, doneAt: null, moves: [], createdAt: dkey(today()), ...extra }); });
}

export function patchTask(id, fn) {
  update((s) => { const x = s.tasks.find((y) => y.id === id); if (x) fn(x, s); });
}

export function toggleTask(id) {
  patchTask(id, (x) => { x.done = !x.done; x.doneAt = x.done ? dkey(today()) : null; });
}

export function deleteTask(id) {
  update((s) => { s.tasks = s.tasks.filter((x) => x.id !== id); });
}

export const starsOn = (s, date) => s.tasks.filter((x) => x.date === date && x.star && !x.done).length;

export const sortTasks = (list) => [...list].sort((a, b) => (a.done - b.done) || (b.star - a.star) || ((a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : 0));

// ---------- kitoblar ----------
export const BOOK_TYPES = { paper: 'Qog‘oz', ebook: 'Elektron', audio: 'Audio' };
export const unitOf = (b) => (b.type === 'audio' ? 'qism' : 'bet');

export function addBook(v) {
  update((s) => { s.books.push({ id: uid(), title: v.title.trim(), author: (v.author || '').trim(), type: v.type || 'paper', total: Number(v.total) || 0, progress: 0, status: v.status || 'queue', cover: v.cover || '', startedAt: v.status === 'reading' ? dkey(today()) : null, finishedAt: v.status === 'done' ? dkey(today()) : null, log: {}, notes: [], rating: 0, takeaways: [], action: '', createdAt: dkey(today()) }); });
}

export function patchBook(id, fn) {
  update((s) => { const b = s.books.find((x) => x.id === id); if (b) fn(b, s); });
}

// Kitob o'qish habitini topish (nomida "kitob" so'zi bor birinchi faol habit)
export const readingHabit = (s) => s.habits.find((h) => !h.archived && /kitob/i.test(h.name));

export function logReading(id, newProgress) {
  const tk = dkey(today());
  update((s) => {
    const b = s.books.find((x) => x.id === id);
    if (!b) return;
    const to = Math.max(0, b.total ? Math.min(b.total, newProgress) : newProgress);
    const delta = to - b.progress;
    if (delta === 0) return;
    b.log = { ...b.log, [tk]: (b.log[tk] || 0) + delta };
    if (!b.log[tk]) delete b.log[tk];
    b.progress = to;
    if (b.status === 'queue') { b.status = 'reading'; b.startedAt = tk; }
    if (!b.startedAt) b.startedAt = tk;
    const h = readingHabit(s);
    if (h && delta > 0) { s.checks[tk] = s.checks[tk] || {}; s.checks[tk][h.id] = 'd'; }
  });
}

export function bookStats(b, t = today()) {
  const pct = b.total ? Math.round((b.progress / b.total) * 100) : null;
  const start = b.startedAt ? parse(b.startedAt) : null;
  const days = start ? Math.max(1, Math.round((t - start) / 864e5) + 1) : 0;
  const avg = days ? b.progress / days : 0;
  let eta = null;
  if (b.status === 'reading' && b.total && avg > 0 && b.progress < b.total) eta = addDays(t, Math.ceil((b.total - b.progress) / avg));
  const readDays = Object.keys(b.log).filter((k) => b.log[k] > 0).length;
  return { pct, days, avg, eta, readDays };
}

export function readingSummary(s, t = today()) {
  const y = String(t.getFullYear());
  const doneYear = s.books.filter((b) => b.status === 'done' && (b.finishedAt || '').startsWith(y)).length;
  const mk = monthKey(t);
  let pagesMonth = 0;
  const days = new Set();
  for (const b of s.books) for (const k in b.log) { if (b.log[k] > 0) days.add(k); if (k.startsWith(mk) && b.type !== 'audio' && b.log[k] > 0) pagesMonth += b.log[k]; }
  let streak = 0;
  let d = new Date(t);
  if (!days.has(dkey(d))) d = addDays(d, -1);
  while (days.has(dkey(d))) { streak++; d = addDays(d, -1); }
  const goal = s.settings.yearGoal || 0;
  const doy = Math.floor((t - new Date(t.getFullYear(), 0, 1)) / 864e5) + 1;
  const expected = goal ? (goal * doy) / 365 : 0;
  return { doneYear, pagesMonth, streak, goal, ahead: Math.round(doneYear - expected) };
}

// ---------- ikonkalar ----------
const ICON_GUESS = [[/oziq|ovqat|bozor|market|korzinka/i, 'shopping-cart'], [/kafe|kofe|restoran|choy/i, 'coffee'], [/transport|taksi|yandex|avtobus|metro/i, 'bus'], [/benzin|yoqilg|gaz quy/i, 'fuel'], [/obuna|internet|aloqa|telefon/i, 'wifi'], [/uy|kvartira|ijara|kommunal|ipoteka/i, 'house'], [/sport|gym|zal|suzish/i, 'dumbbell'], [/sog|dori|apteka|shifo/i, 'heart-pulse'], [/sadaqa|ehson|xayriya/i, 'hand-heart'], [/kiyim/i, 'shirt'], [/ta.?lim|kurs|o.?qish/i, 'graduation-cap'], [/kitob/i, 'book-open'], [/sovg/i, 'gift'], [/bola/i, 'baby'], [/to.?lov/i, 'receipt'], [/sayohat|safar/i, 'plane']];
export const guessIcon = (name) => (ICON_GUESS.find(([re]) => re.test(name || '')) || [0, 'tag'])[1];
export function setUi(key, val) { update((s) => { s.settings.ui = { ...(s.settings.ui || {}), [key]: val }; }); }

// ---------- boshlang'ich namunalar (yangi foydalanuvchi uchun) ----------
const STARTER = [
  ['Erta turish', 'A', '#F2D36B'], ['Sport / mashq', 'A', '#6CB8F5'], ['20 bet kitob o‘qish', 'A', '#E4E4E7'],
  ['10 ming qadam', 'B', '#F4A08A'], ['2 litr suv', 'B', '#7CC4FA'], ['Shakarsiz kun', 'C', '#F28BA8'],
];
export function addStarterHabits() {
  const t = dkey(today());
  update((s) => { for (const [name, priority, color] of STARTER) s.habits.push({ id: uid(), name, criteria: '', priority, color, days: ALL_DAYS.slice(), reminder: null, archived: false, createdAt: t }); });
}

// ---------- odat darajalari (uzluksiz, muzlatishsiz) ----------
export const TIERS = [
  { d: 21, name: 'Barqaror', color: '#7FB2F0' },
  { d: 33, name: 'Mustahkam', color: '#A8D8A0' },
  { d: 66, name: 'O‘zlashtirildi', color: '#F5B642' },
];
// Muzlatishsiz ketma-ketlik: joriy, eng uzun, har bir daraja qachon olingani
export function pureStreak(s, h, t = today()) {
  const start = minDate(s, h);
  const tk = dkey(t);
  let run = 0, best = 0;
  const reached = {};
  for (let d = new Date(start); d <= t; d = addDays(d, 1)) {
    if (!isSched(h, d)) continue;
    if (isDone(s, h, d)) {
      run++;
      if (run > best) best = run;
      for (const x of TIERS) if (run === x.d && !reached[x.d]) reached[x.d] = dkey(d);
    } else if (dkey(d) !== tk) run = 0;
  }
  const tier = [...TIERS].reverse().find((x) => best >= x.d) || null;
  const next = TIERS.find((x) => run < x.d) || null;
  return { cur: run, best, tier, next, reached };
}
