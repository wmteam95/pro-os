import { useState } from 'preact/hooks';
import { useStore, update, uid, today, dkey, parse, addDays, fmtShort, fmtD, fmtK, MON, MONC, WDL, wday, COLORS, isoWeek, guessIcon } from './store.js';
import { fmt, toUZS, daysLeft, markPaid, undoPaid, periodRange, shiftAnchor, sumRange, monthDue } from './money.js';
import { Header, Icon, Seg, Sheet, ColorPick, toast, LIcon, CatBadge, DateInput } from './ui.jsx';
import { saveAndShare } from './files.js';
import { ICON_NAMES } from './icons.js';

let lastTab = 'exp';

export default function Money() {
  const [tab, setTab] = useState(lastTab);
  const pick = (v) => { lastTab = v; setTab(v); };
  return (
    <div class="page">
      <div class="top"><h1>Pul</h1></div>
      <Seg items={[['exp', 'Xarajatlar'], ['pay', 'To‘lovlar']]} value={tab} onChange={pick} />
      <div style="height:12px" />
      {tab === 'exp' ? <Expenses /> : <Payments />}
    </div>
  );
}

// ================= XARAJATLAR =================
// Excel uchun CSV: rus/o'zbek Excel'da ';' ajratgich, UTF-8 BOM bilan
async function exportCSV(list, catOf, kind, a, b) {
  const rows = [...list].sort((x, y) => (x.date < y.date ? -1 : 1));
  const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = ['Sana;Hafta kuni;Kategoriya;Summa (so‘m);Izoh'];
  for (const e of rows) { const d = parse(e.date); lines.push([fmtK(e.date), WDL[wday(d)], q(catOf(e.catId).name), e.amount, q(e.note)].join(';')); }
  lines.push(`;;Jami;${rows.reduce((x, e) => x + e.amount, 0)};`);
  const name = `xarajatlar-${fmtD(a)}${kind === 'day' ? '' : '-' + fmtD(b)}.csv`;
  try { await saveAndShare(name, '\uFEFF' + lines.join('\r\n'), 'text/csv', 'Excel faylni saqlash'); } catch (e) { toast('Eksport bekor qilindi'); }
}
function periodLabel(kind, a, b) {
  if (kind === 'day') return dkey(a) === dkey(today()) ? 'Bugun' : `${WDL[wday(a)]}, ${fmtD(a)}`;
  if (kind === 'week') return `${isoWeek(a).w}-hafta · ${fmtShort(a)} – ${fmtShort(b)}`;
  return `${MONC[a.getMonth()]} ${a.getFullYear()}`;
}

function Expenses() {
  const s = useStore();
  const [kind, setKind] = useState('week');
  const [anchor, setAnchor] = useState(today());
  const [edit, setEdit] = useState(null); // {e} yoki {catId}
  const [cats, setCats] = useState(false);
  const [a, b] = periodRange(kind, anchor);
  const list = sumRange(s.expenses, a, b);
  const total = list.reduce((x, e) => x + e.amount, 0);
  const [pa, pb] = periodRange(kind, shiftAnchor(kind, anchor, -1));
  const prev = sumRange(s.expenses, pa, pb).reduce((x, e) => x + e.amount, 0);
  const diff = prev ? Math.round(((total - prev) / prev) * 100) : null;
  const catOf = (id) => s.cats.find((c) => c.id === id) || { name: 'Kategoriyasiz', color: '#8C8D95', icon: 'tag' };
  const byCat = {};
  list.forEach((e) => { byCat[e.catId] = (byCat[e.catId] || 0) + e.amount; });
  const rows = Object.entries(byCat).sort((x, y) => y[1] - x[1]);
  const days = [...new Set(list.map((e) => e.date))].sort().reverse();
  const limit = s.settings.monthLimit;

  return (
    <>
      <Seg items={[['day', 'Kun'], ['week', 'Hafta'], ['month', 'Oy']]} value={kind} onChange={(v) => { setKind(v); setAnchor(today()); }} />
      <div class="row sb" style="align-items:center;margin:8px 0 4px">
        <button class="ibtn" aria-label="Oldingi" onClick={() => setAnchor(shiftAnchor(kind, anchor, -1))}><Icon.back size={20} /></button>
        <span class="sm muted">{periodLabel(kind, a, b)}</span>
        <button class="ibtn" aria-label="Keyingi" onClick={() => setAnchor(shiftAnchor(kind, anchor, 1))}><Icon.next size={20} /></button>
      </div>
      <div class="col c" style="gap:4px;margin-bottom:14px">
        <span class="num" style="font-size:34px">{fmt(total)} <span class="muted" style="font-size:16px;font-weight:500">so‘m</span></span>
        {diff !== null && <span class="sm" style={{ color: diff > 0 ? '#F4A08A' : '#A8D8A0' }}>oldingi davrdan {Math.abs(diff)}% {diff > 0 ? 'ko‘p' : 'kam'}</span>}
        {kind === 'month' && limit > 0 && <span class="sm muted">oylik limit: {fmt(limit)} · {Math.round((total / limit) * 100)}%</span>}
      </div>
      {kind === 'month' && limit > 0 && <div class="bar" style="margin:-6px 0 14px"><i style={{ width: Math.min(100, (total / limit) * 100) + '%', background: total > limit ? '#F28B8B' : 'var(--ac)' }} /></div>}

      {rows.length > 0 && (
        <div class="card">
          <b>Kategoriyalar bo‘yicha</b>
          {rows.map(([id, v]) => { const c = catOf(id); const p = Math.round((v / total) * 100); return (
            <div class="row" style="gap:12px;align-items:center;margin-top:12px">
              <CatBadge cat={c} size={32} icon={17} />
              <div class="grow">
                <div class="row sb sm"><span>{c.name}</span><span><b>{fmt(v)}</b> <span class="muted">· {p}%</span></span></div>
                <div class="bar" style="height:5px;margin-top:6px"><i style={{ width: p + '%', background: c.color }} /></div>
              </div>
            </div>
          ); })}
        </div>
      )}

      <div class="row sb" style="align-items:center;margin:6px 2px 10px"><b>Tez qo‘shish</b><button class="link" onClick={() => setCats(true)}>Kategoriyalar</button></div>
      {s.cats.length === 0 ? (
        <button class="card empty" style="text-align:center" onClick={() => setCats(true)}>Avval xarajat kategoriyalarini qo‘shing (masalan: Oziq-ovqat, Transport, Kafe) ›</button>
      ) : (
        <div class="catgrid">
          {s.cats.map((c) => <button onClick={() => setEdit({ catId: c.id })}><CatBadge cat={c} size={36} icon={20} /><span>{c.name}</span></button>)}
        </div>
      )}

      <div class="row sb" style="align-items:center;margin:18px 2px 6px"><b>Yozuvlar</b>{list.length > 0 && <button class="link row" style="gap:6px;align-items:center" onClick={() => exportCSV(list, catOf, kind, a, b)}><Icon.file size={16} /> Excel’ga</button>}</div>
      {days.length === 0 && <div class="empty">Bu davrda xarajat yozilmagan.</div>}
      {days.map((d) => {
        const de = list.filter((e) => e.date === d);
        const dt = parse(d);
        return (
          <div style="margin-bottom:10px">
            <div class="row sb xs muted" style="padding:6px 2px"><span>{WDL[wday(dt)]}, {fmtD(dt)}</span><span>{fmt(de.reduce((x, e) => x + e.amount, 0))}</span></div>
            <div class="list">
              {de.map((e) => { const c = catOf(e.catId); return (
                <button class="li" onClick={() => setEdit({ e })}>
                  <CatBadge cat={c} size={34} icon={18} />
                  <span class="grow col left"><span>{e.note || c.name}</span>{e.note && <span class="xs muted">{c.name}</span>}</span>
                  <b>−{fmt(e.amount)}</b>
                </button>
              ); })}
            </div>
          </div>
        );
      })}

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.e ? 'Xarajatni tahrirlash' : 'Yangi xarajat'}>
        {edit && <ExpenseForm init={edit} onClose={() => setEdit(null)} />}
      </Sheet>
      <Sheet open={cats} onClose={() => setCats(false)} title="Kategoriyalar">
        {cats && <CatManager />}
      </Sheet>
    </>
  );
}

function ExpenseForm({ init, onClose }) {
  const s = useStore();
  const e = init.e;
  const [amt, setAmt] = useState(e ? String(e.amount) : '');
  const [cat, setCat] = useState(e ? e.catId : init.catId);
  const [note, setNote] = useState(e?.note || '');
  const [date, setDate] = useState(e?.date || dkey(today()));
  const key = (k) => setAmt(k === '⌫' ? amt.slice(0, -1) : (amt + k).replace(/^0+/, '').slice(0, 11));
  const save = () => {
    const v = Number(amt);
    if (!v) return toast('Summani kiriting');
    update((st) => {
      if (e) Object.assign(st.expenses.find((x) => x.id === e.id), { amount: v, catId: cat, note: note.trim(), date });
      else st.expenses.push({ id: uid(), amount: v, catId: cat, note: note.trim(), date });
    });
    toast('Saqlandi');
    onClose();
  };
  const del = () => { if (confirm('Xarajat o‘chirilsinmi?')) { update((st) => { st.expenses = st.expenses.filter((x) => x.id !== e.id); }); onClose(); } };
  return (
    <div class="col" style="gap:10px">
      <div class="amount">{amt ? fmt(Number(amt)) : '0'} <span class="muted">so‘m</span></div>
      <div class="chips wrap">
        {s.cats.map((c) => <button class={'chip3 ichip' + (c.id === cat ? ' on' : '')} style={{ '--c': c.color }} onClick={() => setCat(c.id)}><LIcon name={c.icon} size={15} />{c.name}</button>)}
      </div>
      <div class="row" style="gap:8px">
        <input class="inp grow" value={note} placeholder="Izoh (ixtiyoriy)" onInput={(ev) => setNote(ev.currentTarget.value)} aria-label="Izoh" />
        <DateInput value={date} onChange={(v) => setDate(v || dkey(today()))} style="width:150px" label="Sana" />
      </div>
      <div class="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'].map((k) => <button onClick={() => key(k)}>{k}</button>)}
      </div>
      <button class="btn1" onClick={save}>Saqlash</button>
      {e && <button class="btn2 danger" onClick={del}>O‘chirish</button>}
    </div>
  );
}

function IconGrid({ value, color, onPick }) {
  return (
    <div class="icongrid">
      {ICON_NAMES.map((n) => <button aria-label={n} class={n === value ? 'on' : ''} style={n === value ? { color } : null} onClick={() => onPick(n)}><LIcon name={n} size={20} /></button>)}
    </div>
  );
}

function CatManager() {
  const s = useStore();
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [sel, setSel] = useState(null);
  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (s.cats.some((c) => c.name.toLowerCase() === n.toLowerCase())) return toast('Bunday kategoriya bor');
    const id = uid();
    update((st) => { st.cats.push({ id, name: n, color, icon: guessIcon(n) }); });
    setName('');
    setColor(COLORS[(s.cats.length + 1) % COLORS.length]);
    setSel(id);
  };
  const patch = (id, k, v) => update((st) => { st.cats.find((c) => c.id === id)[k] = v; });
  const del = (c) => {
    if (s.expenses.some((e) => e.catId === c.id)) return toast('Bu kategoriyada xarajatlar bor — o‘chirib bo‘lmaydi, nomini o‘zgartiring');
    update((st) => { st.cats = st.cats.filter((x) => x.id !== c.id); });
  };
  const move = (i, d) => update((st) => { const j = i + d; if (j < 0 || j >= st.cats.length) return; [st.cats[i], st.cats[j]] = [st.cats[j], st.cats[i]]; });
  return (
    <div class="col" style="gap:8px">
      <div class="row" style="gap:8px">
        <input class="inp grow" value={name} placeholder="Yangi kategoriya" onInput={(e) => setName(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Yangi kategoriya" />
        <button class="ibtn fill" aria-label="Qo‘shish" onClick={add}><Icon.plus /></button>
      </div>
      <p class="xs muted">Ikonka yoki rangni o‘zgartirish uchun kategoriya ikonkasini bosing.</p>
      {s.cats.map((c, i) => (
        <div class="col" style="gap:10px;padding:8px 0;border-top:1px solid var(--line)">
          <div class="row" style="gap:8px;align-items:center">
            <button aria-label="Ikonka va rang" onClick={() => setSel(sel === c.id ? null : c.id)} style="border-radius:12px"><CatBadge cat={c} size={44} icon={22} /></button>
            <input class="inp grow" style="height:44px" value={c.name} onChange={(e) => patch(c.id, 'name', e.currentTarget.value.trim() || c.name)} aria-label="Kategoriya nomi" />
            <button class="ibtn" aria-label="Yuqoriga" onClick={() => move(i, -1)}>↑</button>
            <button class="ibtn" aria-label="O‘chirish" onClick={() => del(c)} style="color:var(--mu2)"><Icon.trash size={18} /></button>
          </div>
          {sel === c.id && (<>
            <ColorPick colors={COLORS} value={c.color} onChange={(v) => patch(c.id, 'color', v)} />
            <IconGrid value={c.icon} color={c.color} onPick={(v) => patch(c.id, 'icon', v)} />
          </>)}
        </div>
      ))}
      {s.cats.length > 0 && <p class="xs muted" style="margin-top:6px">Ikonkalar: Lucide (lucide.dev), ISC litsenziyasi.</p>}
    </div>
  );
}

// ================= TO'LOVLAR =================
function Payments() {
  const s = useStore();
  const t = today();
  const [filter, setFilter] = useState('all');
  const [edit, setEdit] = useState(null);
  const [rate, setRate] = useState(false);
  const R = s.settings.usdRate;
  const md = monthDue(s, t);
  const ok = (p) => filter === 'all' || (filter === 'req' && p.required) || (filter === 'month' && p.period === 'month') || (filter === 'year' && p.period === 'year');
  const act = s.payments.filter((p) => p.active && ok(p)).sort((x, y) => (x.nextDate < y.nextDate ? -1 : 1));
  const groups = [
    ['KECHIKKAN', act.filter((p) => daysLeft(p, t) < 0)],
    ['7 KUN ICHIDA', act.filter((p) => { const d = daysLeft(p, t); return d >= 0 && d <= 7; })],
    ['30 KUN ICHIDA', act.filter((p) => { const d = daysLeft(p, t); return d > 7 && d <= 31; })],
    ['KEYINROQ', act.filter((p) => daysLeft(p, t) > 31)],
  ];
  const off = s.payments.filter((p) => !p.active);
  const pcat = (p) => p.catId && s.cats.find((c) => c.id === p.catId);
  const payEarly = (p) => { if (confirm(`“${p.name}” oldindan to‘landi deb belgilansinmi?\nSumma xarajatlarga yoziladi, keyingi sana ${p.period === 'month' ? 'bir oyga' : 'bir yilga'} suriladi.`)) pay(p); };
  const pay = (p) => { markPaid(p.id); toast(`${p.name} — to‘landi, keyingi sana surildi`); };

  return (
    <>
      <div class="card">
        <span class="muted sm">{MONC[t.getMonth()]}da to‘lanadi</span>
        <div class="num" style="font-size:30px;margin:4px 0">{fmt(md.total)} <span class="muted" style="font-size:15px;font-weight:500">so‘m</span></div>
        <div class="chips wrap" style="margin-top:6px">
          <span class="chip4">To‘landi: {fmt(md.paid)}</span>
          <span class="chip4">Majburiy: {fmt(md.req)}</span>
          <span class="chip4">Ixtiyoriy: {fmt(md.opt)}</span>
        </div>
        <div class="row sb" style="align-items:center;border-top:1px solid var(--c2);margin-top:12px;padding-top:10px">
          <span class="sm muted">Dollar kursi (qo‘lda)</span>
          <button class="mini" style="color:var(--tx)" onClick={() => setRate(true)}>1 $ = {R.toLocaleString('ru-RU', { minimumFractionDigits: 2 })}</button>
        </div>
      </div>

      <div class="row sb" style="align-items:center;margin-bottom:10px">
        <div class="chips">
          {[['all', 'Hammasi'], ['req', 'Majburiy'], ['month', 'Oylik'], ['year', 'Yillik']].map(([v, l]) => <button class={'chip3' + (filter === v ? ' on' : '')} style="--c:var(--ac)" onClick={() => setFilter(v)}>{l}</button>)}
        </div>
        <button class="ibtn acc" aria-label="To‘lov qo‘shish" onClick={() => setEdit({})}><Icon.plus /></button>
      </div>

      {groups.map(([g, items]) => items.length > 0 && (
        <div style="margin-bottom:8px">
          <div class="lbl" style={{ marginTop: '8px', color: g === 'KECHIKKAN' ? '#F28B8B' : null }}>{g}</div>
          {items.map((p) => {
            const d = daysLeft(p, t);
            const soon = d <= 7;
            return (
              <div class="card" style="padding:12px">
                <button class="row left" style="gap:12px;align-items:center;width:100%" onClick={() => setEdit({ p })}>
                  <span class="daysbox" style={{ background: d < 0 ? 'var(--badbg)' : soon ? 'var(--acbg)' : 'var(--c2)', color: d < 0 ? '#F4B4BC' : soon ? 'var(--ac)' : 'var(--mu)' }}><b>{Math.abs(d)}</b><span>{d < 0 ? 'kech' : 'kun'}</span></span>
                  <span class="grow col left" style="gap:4px;min-width:0">
                    {p.name.length > (soon ? 16 : 9) ? (<>
                      <span style="font-weight:500;line-height:1.3;overflow-wrap:anywhere">{p.name}</span>
                      <span class="sm muted">{fmtK(p.nextDate)}</span>
                    </>) : (
                      <span style="white-space:nowrap"><span style="font-weight:500">{p.name}</span><span class="muted"> | </span><span class="sm muted">{fmtK(p.nextDate)}</span></span>
                    )}
                    <span class="row" style="gap:4px 6px;align-items:center;flex-wrap:wrap">
                      {pcat(p) && <span style={{ color: pcat(p).color, display: 'flex' }}><LIcon name={pcat(p).icon} size={14} /></span>}
                      <b class="sm">{fmt(toUZS(p, R))} so‘m</b>
                      <span class="xs muted">/ {p.period === 'month' ? 'oy' : 'yil'}</span>
                      {p.card && <span class="cardchip">{p.card}</span>}
                    </span>
                  </span>
                  {!soon && <span class="paylater" role="button" tabIndex={0} aria-label="Oldindan to‘landi" onClick={(e) => { e.stopPropagation(); payEarly(p); }}>To‘landi</span>}
                </button>
                {soon && <button class="btn2" style="height:42px" onClick={() => pay(p)}><Icon.check size={18} /> To‘landi deb belgilash</button>}
              </div>
            );
          })}
        </div>
      ))}
      {act.length === 0 && <div class="empty">To‘lov yo‘q.</div>}
      {off.length > 0 && filter === 'all' && (
        <>
          <div class="lbl">TO‘XTATILGAN</div>
          <div class="list">{off.map((p) => <button class="li" onClick={() => setEdit({ p })}><span class="grow left muted">{p.name}</span><Icon.next size={18} /></button>)}</div>
        </>
      )}
      <p class="hint">To‘lov kunidan 3 kun, 1 kun oldin va o‘sha kuni {s.settings.payRemindTime} da eslatma keladi. “To‘landi” bosilsa, summa xarajatlarga tanlangan kategoriya bilan yoziladi va keyingi sana suriladi.</p>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.p ? 'To‘lovni tahrirlash' : 'Yangi to‘lov'}>
        {edit && <PaymentForm p={edit.p} onClose={() => setEdit(null)} />}
      </Sheet>
      <Sheet open={rate} onClose={() => setRate(false)} title="Dollar kursi">
        {rate && <RateForm onClose={() => setRate(false)} />}
      </Sheet>
    </>
  );
}

function RateForm({ onClose }) {
  const s = useStore();
  const [v, setV] = useState(String(s.settings.usdRate).replace('.', ','));
  const save = () => {
    const n = Number(v.replace(/\s/g, '').replace(',', '.'));
    if (!n || n < 1) return toast('Kursni to‘g‘ri kiriting');
    update((st) => { st.settings.usdRate = n; });
    onClose();
  };
  return (
    <div class="col" style="gap:8px">
      <label class="fl">1 dollar necha so‘m
        <input class="inp" inputmode="decimal" value={v} onInput={(e) => setV(e.currentTarget.value)} />
      </label>
      <p class="xs muted">Dollardagi to‘lovlar shu kurs bo‘yicha so‘mga aylantiriladi.</p>
      <button class="btn1" onClick={save}>Saqlash</button>
    </div>
  );
}

function PaymentForm({ p, onClose }) {
  const s = useStore();
  const [f, setF] = useState(() => p ? { ...p, amount: String(p.amount).replace('.', ','), catId: p.catId || '', card: p.card || '' } : { name: '', catId: '', required: true, period: 'month', amount: '', currency: 'UZS', card: '', nextDate: dkey(addDays(today(), 7)), remind: true, active: true });
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = () => {
    const amount = Number(String(f.amount).replace(/\s/g, '').replace(',', '.'));
    if (!f.name.trim()) return toast('Nomini yozing');
    if (!amount) return toast('Summani kiriting');
    if (!f.nextDate) return toast('Sanani tanlang');
    update((st) => {
      const v = { ...f, name: f.name.trim(), card: (f.card || '').trim(), amount };
      if (p) Object.assign(st.payments.find((x) => x.id === p.id), v);
      else st.payments.push({ ...v, id: uid(), history: [] });
    });
    onClose();
  };
  const del = () => { if (confirm(`"${p.name}" o‘chirilsinmi? (To‘lov tarixi xarajatlarda qoladi)`)) { update((st) => { st.payments = st.payments.filter((x) => x.id !== p.id); }); onClose(); } };
  const last = p?.history?.[p.history.length - 1];
  return (
    <div class="col">
      <label class="fl">Nomi<input class="inp" value={f.name} placeholder="Masalan: Uy interneti" onInput={(e) => set('name', e.currentTarget.value)} /></label>
      <div class="fl">Xarajat kategoriyasi
        <div class="chips wrap" style="margin-top:6px">
          <button class={'chip3' + (!f.catId ? ' on' : '')} style="--c:var(--mu3)" onClick={() => set('catId', '')}>To‘lovlar</button>
          {s.cats.filter((c) => c.name !== 'To‘lovlar').map((c) => <button class={'chip3 ichip' + (f.catId === c.id ? ' on' : '')} style={{ '--c': c.color }} onClick={() => set('catId', c.id)}><LIcon name={c.icon} size={15} />{c.name}</button>)}
        </div>
        <span class="xs muted" style="margin-top:4px">“To‘landi” bosilganda summa shu kategoriyaga yoziladi.</span>
      </div>
      <div class="fl">Zaruriyat<Seg items={[[true, 'Majburiy'], [false, 'Ixtiyoriy']]} value={f.required} onChange={(v) => set('required', v)} /></div>
      <div class="fl">To‘lov turi<Seg items={[['month', 'Oylik'], ['year', 'Yillik']]} value={f.period} onChange={(v) => set('period', v)} /></div>
      <div class="row" style="gap:8px">
        <label class="fl grow">Summa<input class="inp" inputmode="decimal" value={f.amount} onInput={(e) => set('amount', e.currentTarget.value)} /></label>
        <div class="fl" style="width:130px">Valyuta<Seg items={[['UZS', 'so‘m'], ['USD', '$']]} value={f.currency} onChange={(v) => set('currency', v)} /></div>
      </div>
      <div class="fl">Keyingi to‘lov sanasi<DateInput value={f.nextDate} onChange={(v) => set('nextDate', v)} label="Keyingi to‘lov sanasi" /></div>
      <div class="fl">Karta
        <div class="chips wrap" style="margin-top:6px">
          <button class={'chip3' + (!f.card ? ' on' : '')} style="--c:var(--mu3)" onClick={() => set('card', '')}>—</button>
          {(s.settings.cards || []).map((c) => <button class={'chip3' + (f.card === c ? ' on' : '')} style="--c:#7FB2F0" onClick={() => set('card', c)}>{c}</button>)}
          {f.card && !(s.settings.cards || []).includes(f.card) && <button class="chip3 on" style="--c:#7FB2F0">{f.card}</button>}
        </div>
        {!(s.settings.cards || []).length && <span class="xs muted" style="margin-top:4px">Kartalarni Sozlamalar → Kartalar bo‘limida qo‘shing.</span>}
      </div>
      <label class="sw" style="margin-bottom:12px"><input type="checkbox" checked={f.remind} onChange={(e) => set('remind', e.currentTarget.checked)} /><span>Eslatma (3 kun, 1 kun oldin va o‘sha kuni)</span></label>
      <label class="sw" style="margin-bottom:12px"><input type="checkbox" checked={f.active} onChange={(e) => set('active', e.currentTarget.checked)} /><span>Faol (o‘chirilsa — to‘xtatilganlar ro‘yxatiga o‘tadi)</span></label>
      <button class="btn1" onClick={save}>Saqlash</button>
      {last && <button class="btn2" onClick={() => { undoPaid(p.id); onClose(); toast('Oxirgi to‘lov bekor qilindi'); }}>Oxirgi to‘lovni bekor qilish ({last.date.split('-').reverse().join('.')})</button>}
      {p?.history?.length > 0 && <p class="xs muted" style="margin-top:10px">To‘lov tarixi: {p.history.slice(-6).map((h) => `${h.date.split('-').reverse().join('.')} — ${fmt(h.amount)}`).join('; ')}</p>}
      {p && <button class="btn2 danger" onClick={del}>O‘chirish</button>}
    </div>
  );
}
