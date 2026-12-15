import { useState, useRef } from 'preact/hooks';
import { searchBooks, downloadCover, fileToCover } from './bookSearch.js';
import { useStore, update, today, addDays, dkey, parse, MON, fmtD, BOOK_TYPES, unitOf, addBook, patchBook, logReading, bookStats, readingSummary, readingHabit, addTask } from './store.js';
import { Header, Icon, Sheet, Seg, toast } from './ui.jsx';

const COVERS = ['#F2D36B', '#A8D8A0', '#6CB8F5', '#F4A08A', '#A9A6F2', '#7CC4FA', '#F28BA8', '#E4E4E7'];
const cover = (b) => COVERS[[...b.id].reduce((n, c) => n + c.charCodeAt(0), 0) % COVERS.length];
const dshort = (d) => fmtD(d);
const progText = (b) => (b.total ? `${b.progress} / ${b.total} ${unitOf(b)}` : `${b.progress} ${unitOf(b)}`);

function Cover({ b, w = 56, h = 80, fs = 9 }) {
  if (b.cover) return <img class="cover" src={b.cover} alt="" style={{ width: w + 'px', height: h + 'px', objectFit: 'cover', padding: 0 }} />;
  return <span class="cover" style={{ width: w + 'px', height: h + 'px', background: cover(b), fontSize: fs + 'px' }}>{w > 40 ? b.title.toUpperCase() : ''}</span>;
}

// Muqova: ko'rinishi + galereyadan almashtirish
function CoverPick({ f, set }) {
  const ref = useRef(null);
  const pick = async (e) => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (file) set('cover', await fileToCover(file)); };
  return (
    <div class="row" style="gap:14px;align-items:flex-end;margin-bottom:8px">
      <Cover b={{ id: f.title || 'x', title: f.title || 'Kitob', cover: f.cover }} w={84} h={124} fs={11} />
      <div class="col" style="gap:8px">
        {f.src && <span class="xs" style="color:#7ED6A0">✓ {f.src}’dan olindi</span>}
        <button class="mini" onClick={() => ref.current.click()}>{f.cover ? 'Muqovani almashtirish' : 'Muqova qo‘shish'}</button>
        {f.cover && <button class="mini muted" onClick={() => set('cover', '')}>Muqovani olib tashlash</button>}
      </div>
      <input ref={ref} type="file" accept="image/*" style="display:none" onChange={pick} />
    </div>
  );
}

// ---------- "Bugun o'qidim" ----------
export function LogSheet({ initial, onClose }) {
  const s = useStore();
  const reading = s.books.filter((b) => b.status === 'reading');
  const [id, setId] = useState(initial || reading[0]?.id);
  const b = s.books.find((x) => x.id === id);
  const [val, setVal] = useState(b ? b.progress : 0);
  if (!b) return <div class="empty">Hozir o‘qilayotgan kitob yo‘q. Navbatdagi kitobni “Boshlash” bilan boshlang.</div>;
  const audio = b.type === 'audio';
  const pick = (x) => { setId(x.id); setVal(x.progress); };
  const clamp = (v) => Math.max(0, b.total ? Math.min(b.total, v) : v);
  const delta = val - b.progress;
  const h = readingHabit(s);
  const save = () => { logReading(b.id, val); toast(delta > 0 ? `+${delta} ${unitOf(b)} yozildi` : 'Saqlandi'); onClose(); };
  return (
    <div class="col" style="gap:14px">
      {reading.length > 1 && (
        <div class="row" style="gap:8px">
          {reading.map((x) => <button class={'bookpick' + (x.id === id ? ' on' : '')} onClick={() => pick(x)}><b>{x.title}</b><span class="xs muted">{BOOK_TYPES[x.type].toLowerCase()} · {progText(x)}</span></button>)}
        </div>
      )}
      <div class="col c" style="gap:4px">
        <span class="sm muted">{audio ? 'Nechanchi qismgacha eshitdingiz?' : 'Qaysi betgacha o‘qidingiz?'}</span>
        <div class="row" style="gap:16px;align-items:center">
          <button class="ibtn box big" aria-label="Kamaytirish" onClick={() => setVal(clamp(val - 1))}>−</button>
          <input class="bignum" inputmode="numeric" value={val} onInput={(e) => setVal(clamp(Number(e.currentTarget.value.replace(/\D/g, '')) || 0))} aria-label="Joriy holat" />
          <button class="ibtn box big" aria-label="Ko‘paytirish" onClick={() => setVal(clamp(val + 1))}>+</button>
        </div>
        <span class="sm acc">{b.total ? `/ ${b.total} · ` : ''}bugun {delta >= 0 ? '+' : ''}{delta} {unitOf(b)}{b.total ? ` · ${Math.round((val / b.total) * 100)}%` : ''}</span>
      </div>
      <div class="row" style="gap:8px">
        {(audio ? [1, 2, 3, 5] : [5, 10, 20, 30]).map((n) => <button class="mini grow" style="height:40px;color:var(--tx2)" onClick={() => setVal(clamp(val + n))}>+{n}</button>)}
      </div>
      {h && <div class="ok-note"><Icon.check size={18} stroke="#A8D8A0" /> “{h.name}” habitiga bugun avtomatik galochka qo‘yiladi</div>}
      <button class="btn1" onClick={save}>Saqlash</button>
      {b.total > 0 && val >= b.total && <p class="sm muted c">Oxirgi {unitOf(b)} — kitob sahifasida “Tugatdim” ni bosing.</p>}
    </div>
  );
}

// ---------- Kitob qo'shish ----------
function AddSheet({ onClose }) {
  const [f, setF] = useState({ title: '', author: '', type: 'paper', total: '', status: 'queue', cover: '' });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const [mode, setMode] = useState('search');
  const [q, setQ] = useState('');
  const [st, setSt] = useState({ busy: false, res: null, err: '' });
  const [picking, setPicking] = useState(-1);
  const find = async () => {
    if (!q.trim()) return;
    setSt({ busy: true, res: null, err: '' });
    try { const res = await searchBooks(q.trim()); setSt({ busy: false, res, err: '' }); }
    catch (e) { setSt({ busy: false, res: null, err: e && e.limit ? 'Kitob bazalari hozir band (so‘rovlar limiti). Birozdan keyin urinib ko‘ring yoki qo‘lda kiriting.' : 'Qidirib bo‘lmadi. Internetni tekshiring.', code: String(e && e.message || e).slice(0, 80) }); }
  };
  const choose = async (r, i) => {
    setPicking(i);
    const cov = await downloadCover(r.cover);
    setF((p) => ({ ...p, title: r.title, author: r.author, total: r.pages ? String(r.pages) : '', cover: cov, src: r.src }));
    setPicking(-1); setMode('form');
  };
  const save = () => {
    if (!f.title.trim()) return toast('Kitob nomini yozing');
    addBook(f); toast('Kitob qo‘shildi'); onClose();
  };
  if (mode === 'search') return (
    <div class="col" style="gap:10px">
      <div class="row" style="gap:8px">
        <input class="inp grow" value={q} placeholder="Kitob nomi yoki muallif" onInput={(e) => setQ(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && find()} aria-label="Kitob nomi" />
        <button class="mini acc" style="height:48px;padding:0 16px" onClick={find}>Qidirish</button>
      </div>
      {st.busy && <div class="muted sm" style="padding:8px 0">Qidirilmoqda…</div>}
      {st.err && <div class="sm" style="color:#F28B8B">{st.err}{st.code && <div style="opacity:.6;font-size:11px;margin-top:2px">{st.code}</div>}</div>}
      {st.res && <div class="xs muted">{st.res.length ? `${st.res.length} ta natija · Google Books va Open Library` : 'Hech narsa topilmadi'}</div>}
      {st.res && st.res.map((r, i) => (
        <button class="bres" onClick={() => choose(r, i)} disabled={picking >= 0}>
          {r.cover ? <img src={r.cover} alt="" class="bres-img" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : <span class="bres-img" />}
          <span class="grow col left" style="gap:2px"><b style="font-weight:600;line-height:1.3">{r.title}</b><span class="sm muted">{r.author}</span><span class="xs muted">{[r.year, r.pages ? r.pages + ' bet' : '', r.lang].filter(Boolean).join(' · ')}</span></span>
          {picking === i ? <span class="xs muted">…</span> : <Icon.next size={18} />}
        </button>
      ))}
      <div class="col c" style="gap:8px;margin-top:6px"><span class="sm muted">Kerakli kitob topilmadimi?</span><button class="btn2" style="margin:0" onClick={() => { setF((p) => ({ ...p, title: q.trim() })); setMode('form'); }}>Qo‘lda kiritish</button></div>
    </div>
  );
  return (
    <div class="col">
      <CoverPick f={f} set={set} />
      <label class="fl">Nomi<input class="inp" value={f.title} onInput={(e) => set('title', e.currentTarget.value)} /></label>
      <label class="fl">Muallif<input class="inp" value={f.author} onInput={(e) => set('author', e.currentTarget.value)} /></label>
      <div class="fl">Turi<Seg items={Object.entries(BOOK_TYPES)} value={f.type} onChange={(v) => set('type', v)} /></div>
      <label class="fl">{f.type === 'audio' ? 'Treklar (qismlar) soni' : 'Betlar soni'}<input class="inp" inputmode="numeric" value={f.total} onInput={(e) => set('total', e.currentTarget.value.replace(/\D/g, ''))} /></label>
      <div class="fl">Holati<Seg items={[['queue', 'Navbatda'], ['reading', 'O‘qilmoqda'], ['done', 'O‘qildi']]} value={f.status} onChange={(v) => set('status', v)} /></div>
      {f.type === 'audio' && f.src && <p class="xs muted">Audio kitobda treklar sonini o‘zingiz kiriting.</p>}
      <button class="btn1" onClick={save}>Saqlash</button>
    </div>
  );
}

function BulkSheet({ onClose }) {
  const [txt, setTxt] = useState('');
  const [type, setType] = useState('paper');
  const lines = txt.split('\n').map((l) => l.trim()).filter(Boolean);
  const save = () => {
    if (!lines.length) return;
    update((s) => {
      for (const l of lines) {
        const [title, author = ''] = l.split(/\s+[—–-]\s+/);
        s.books.push({ id: Math.random().toString(36).slice(2, 10), title: title.trim(), author: author.trim(), type, total: 0, progress: 0, status: 'queue', startedAt: null, finishedAt: null, log: {}, notes: [], rating: 0, takeaways: [], action: '', createdAt: dkey(today()) });
      }
    });
    toast(`${lines.length} ta kitob navbatga qo‘shildi`); onClose();
  };
  return (
    <div class="col" style="gap:10px">
      <p class="sm muted">Har qatorga bitta kitob: <b>Nomi — Muallif</b>. Betlar sonini keyin, kitobni boshlaganda kiritasiz.</p>
      <textarea class="inp area" rows="8" value={txt} placeholder={'Deep Work — Kal Nyuport\nO‘tkan kunlar — Abdulla Qodiriy'} onInput={(e) => setTxt(e.currentTarget.value)} aria-label="Kitoblar ro‘yxati" />
      <Seg items={Object.entries(BOOK_TYPES)} value={type} onChange={setType} />
      <button class="btn1" onClick={save}>{lines.length ? `${lines.length} ta kitobni qo‘shish` : 'Qo‘shish'}</button>
    </div>
  );
}

function GoalSheet({ onClose }) {
  const s = useStore();
  const [g, setG] = useState(s.settings.yearGoal || 12);
  return (
    <div class="col" style="gap:12px">
      <div class="row" style="gap:16px;align-items:center;justify-content:center">
        <button class="ibtn box big" onClick={() => setG(Math.max(1, g - 1))}>−</button>
        <b style="font-size:40px;min-width:80px;text-align:center">{g}</b>
        <button class="ibtn box big" onClick={() => setG(g + 1)}>+</button>
      </div>
      <p class="sm muted c">kitob — {today().getFullYear()}-yil uchun maqsad</p>
      <button class="btn1" onClick={() => { update((st) => { st.settings.yearGoal = g; }); onClose(); }}>Saqlash</button>
    </div>
  );
}

// ---------- Ro'yxat (Reja → Kitoblar) ----------
let lastTab = 'reading';
export function BooksPanel({ go }) {
  const s = useStore();
  const [tab, setTab] = useState(lastTab);
  const [sheet, setSheet] = useState(null);
  const sum = readingSummary(s);
  const by = (st) => s.books.filter((b) => b.status === st);
  const reading = by('reading'), queue = by('queue');
  const done = by('done').sort((a, b) => ((a.finishedAt || '') < (b.finishedAt || '') ? 1 : -1));
  const pick = (v) => { lastTab = v; setTab(v); };
  const start = (b) => { patchBook(b.id, (x) => { x.status = 'reading'; x.startedAt = dkey(today()); }); if (!b.total) go('book', b.id); else toast('Boshlandi'); };

  return (
    <>
      <button class="card left" style="display:block" onClick={() => setSheet('goal')}>
        <span class="row sb sm muted"><span>{today().getFullYear()}-yil maqsadi</span>{sum.goal > 0 && <span>rejadan <b style={{ color: sum.ahead >= 0 ? '#A8D8A0' : '#F4A08A' }}>{sum.ahead >= 0 ? `${sum.ahead} oldinda` : `${-sum.ahead} orqada`}</b></span>}</span>
        <span class="row" style="align-items:baseline;gap:8px;margin-top:6px"><span class="num">{sum.doneYear}</span><span class="muted">/ {sum.goal} kitob o‘qildi</span></span>
        <span class="bar" style="display:block"><i style={{ width: Math.min(100, sum.goal ? (sum.doneYear / sum.goal) * 100 : 0) + '%' }} /></span>
        <span class="chips wrap" style="margin-top:10px"><span class="chip4">Bu oy: {sum.pagesMonth} bet</span><span class="chip4">O‘qish streaki: {sum.streak} kun</span></span>
      </button>

      <Seg items={[['reading', `O‘qilmoqda · ${reading.length}`], ['queue', `Navbatda · ${queue.length}`], ['done', `O‘qildi · ${done.length}`]]} value={tab} onChange={pick} />
      <div style="height:12px" />

      {tab === 'reading' && (<>
        {reading.length === 0 && <div class="empty">Hozir o‘qilayotgan kitob yo‘q. “Navbatda” bo‘limidan birini boshlang.</div>}
        {reading.map((b) => { const st = bookStats(b); return (
          <button class="card left bookcard" onClick={() => go('book', b.id)}>
            <Cover b={b} />
            <span class="grow col" style="gap:6px">
              <b style="font-size:16px;line-height:1.25">{b.title}</b>
              <span class="sm muted">{b.author}{b.author ? ' · ' : ''}{BOOK_TYPES[b.type].toLowerCase()}</span>
              {st.pct !== null && <span class="bar" style="height:6px;margin-top:4px;display:block"><i style={{ width: st.pct + '%' }} /></span>}
              <span class="row sb xs muted"><span>{progText(b)}{st.pct !== null ? ` · ${st.pct}%` : ''}</span>{st.eta && <span>≈ {dshort(st.eta)}</span>}</span>
            </span>
          </button>
        ); })}
        {reading.length > 0 && <button class="btn1" onClick={() => setSheet('log')}><Icon.plus size={20} /> Bugun o‘qidim</button>}
      </>)}

      {tab === 'queue' && (<>
        {queue.length > 0 && (
          <div class="list">
            {queue.map((b) => (
              <div class="li">
                <Cover b={b} w={30} h={42} />
                <button class="grow col left" onClick={() => go('book', b.id)}><span>{b.title}</span><span class="xs muted">{b.author}{b.author ? ' · ' : ''}{BOOK_TYPES[b.type].toLowerCase()}{b.total ? ` · ${b.total} ${unitOf(b)}` : ''}</span></button>
                <button class="mini" onClick={() => start(b)}>Boshlash</button>
              </div>
            ))}
          </div>
        )}
        {queue.length === 0 && <div class="empty">Navbatda kitob yo‘q.</div>}
        <button class="btn2 dashed" onClick={() => setSheet('bulk')}>Ro‘yxatni bir yo‘la qo‘shish</button>
      </>)}

      {tab === 'done' && (<>
        {done.length === 0 && <div class="empty">Hali tugatilgan kitob yo‘q.</div>}
        {done.map((b) => (
          <button class="card left" style="display:block" onClick={() => go('book', b.id)}>
            <span class="row sb" style="gap:8px"><b>{b.title}</b><span class="acc sm" style="white-space:nowrap">{'★'.repeat(b.rating || 0)}<span style="color:var(--bd)">{'★'.repeat(5 - (b.rating || 0))}</span></span></span>
            <span class="xs muted" style="display:block;margin-top:4px">{b.author}{b.finishedAt ? ` · ${dshort(parse(b.finishedAt))}` : ''}</span>
            {b.takeaways?.[0] && <span class="sm" style="display:block;margin-top:6px;color:var(--tx2)">“{b.takeaways[0]}”</span>}
          </button>
        ))}
      </>)}

      <button class="btn2" onClick={() => setSheet('add')}><Icon.plus size={18} /> Kitob qo‘shish</button>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={{ log: 'Bugun o‘qidim', add: 'Yangi kitob', bulk: 'Ro‘yxatni qo‘shish', goal: 'Yillik maqsad' }[sheet]}>
        {sheet === 'log' && <LogSheet onClose={() => setSheet(null)} />}
        {sheet === 'add' && <AddSheet onClose={() => setSheet(null)} />}
        {sheet === 'bulk' && <BulkSheet onClose={() => setSheet(null)} />}
        {sheet === 'goal' && <GoalSheet onClose={() => setSheet(null)} />}
      </Sheet>
    </>
  );
}

// ---------- Kitob sahifasi ----------
function EditSheet({ b, onClose, home }) {
  const [f, setF] = useState({ title: b.title, author: b.author, type: b.type, total: String(b.total || ''), cover: b.cover || '' });
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  return (
    <div class="col">
      <CoverPick f={f} set={set} />
      <label class="fl">Nomi<input class="inp" value={f.title} onInput={(e) => set('title', e.currentTarget.value)} /></label>
      <label class="fl">Muallif<input class="inp" value={f.author} onInput={(e) => set('author', e.currentTarget.value)} /></label>
      <div class="fl">Turi<Seg items={Object.entries(BOOK_TYPES)} value={f.type} onChange={(v) => set('type', v)} /></div>
      <label class="fl">{f.type === 'audio' ? 'Treklar (qismlar) soni' : 'Betlar soni'}<input class="inp" inputmode="numeric" value={f.total} onInput={(e) => set('total', e.currentTarget.value.replace(/\D/g, ''))} /></label>
      <button class="btn1" onClick={() => { if (!f.title.trim()) return; patchBook(b.id, (x) => { x.title = f.title.trim(); x.author = f.author.trim(); x.type = f.type; x.total = Number(f.total) || 0; x.cover = f.cover || ''; }); onClose(); }}>Saqlash</button>
      <button class="btn2 danger" onClick={() => { if (confirm(`“${b.title}” o‘chirilsinmi?`)) { update((s) => { s.books = s.books.filter((x) => x.id !== b.id); }); home(); } }}>O‘chirish</button>
    </div>
  );
}

function NoteSheet({ b, onClose }) {
  const [t, setT] = useState('');
  return (
    <div class="col" style="gap:10px">
      <textarea class="inp area" rows="4" value={t} placeholder="Fikr yoki iqtibos…" onInput={(e) => setT(e.currentTarget.value)} aria-label="Fikr" />
      <button class="btn1" onClick={() => { if (!t.trim()) return; patchBook(b.id, (x) => { x.notes = [...(x.notes || []), { text: t.trim(), at: x.progress, date: dkey(today()) }]; }); onClose(); }}>Saqlash · {b.progress}-{unitOf(b)}</button>
    </div>
  );
}

export function BookDetail({ id, back, go }) {
  const s = useStore();
  const b = s.books.find((x) => x.id === id);
  const [sheet, setSheet] = useState(null);
  if (!b) return <div class="page"><Header onBack={back} title="" /><div class="empty">Kitob topilmadi</div></div>;
  const st = bookStats(b);
  const t = today();
  const bars = Array.from({ length: 14 }, (_, i) => { const k = dkey(addDays(t, i - 13)); return b.log[k] || 0; });
  const mx = Math.max(1, ...bars);
  const statusTxt = { queue: 'Navbatda', reading: 'O‘qilmoqda', done: 'O‘qildi', dropped: 'Tashlab qo‘yilgan' }[b.status];
  const drop = () => patchBook(b.id, (x) => { x.status = x.status === 'dropped' ? 'queue' : 'dropped'; });
  return (
    <div class="page">
      <Header onBack={back} title="" right={<button class="tbtn muted" onClick={() => setSheet('edit')}>Tahrirlash</button>} />
      <div class="row" style="gap:16px;margin-bottom:16px">
        <Cover b={b} w={96} h={140} fs={13} />
        <div class="col" style="gap:6px;justify-content:center">
          <h2>{b.title}</h2>
          <span class="muted">{b.author}</span>
          <span class="chips wrap"><span class="chip4">{BOOK_TYPES[b.type]}{b.total ? ` · ${b.total} ${unitOf(b)}` : ''}</span><span class="chip4" style="color:var(--ac)">{statusTxt}</span></span>
        </div>
      </div>

      {b.status !== 'done' && (
        <div class="card">
          <div class="row sb" style="align-items:baseline"><span class="num">{st.pct !== null ? st.pct + '%' : b.progress}</span><span class="muted">{progText(b)}</span></div>
          {st.pct !== null && <div class="bar"><i style={{ width: st.pct + '%' }} /></div>}
          {!b.total && <p class="sm" style="margin-top:8px;color:#F4A08A">Foiz va tugash sanasi uchun “Tahrirlash”da {b.type === 'audio' ? 'qismlar' : 'betlar'} sonini kiriting.</p>}
          <button class="btn1" onClick={() => setSheet('log')}>{b.type === 'audio' ? 'Qayergacha eshitdim?' : 'Qayergacha o‘qidim?'}</button>
        </div>
      )}

      {b.status === 'done' && (
        <div class="card">
          <div class="row sb"><b>Tugatildi {b.finishedAt ? dshort(parse(b.finishedAt)) : ''}</b><span class="acc">{'★'.repeat(b.rating || 0)}</span></div>
          {(b.takeaways || []).filter(Boolean).map((k, i) => <p class="sm" style="margin-top:8px;color:var(--tx2)">{i + 1}. {k}</p>)}
          {b.action && <p class="sm" style="margin-top:8px"><span class="muted">Amaliy qadam:</span> {b.action}</p>}
        </div>
      )}

      {b.startedAt && (
        <div class="g3">
          <div class="tile"><span class="muted xs">Boshlangan</span><b style="font-size:16px">{dshort(parse(b.startedAt))}</b></div>
          <div class="tile"><span class="muted xs">O‘rtacha</span><b style="font-size:16px">{st.avg ? (st.avg < 10 ? st.avg.toFixed(1) : Math.round(st.avg)) : 0} {unitOf(b)}/kun</b></div>
          <div class="tile"><span class="muted xs">{b.status === 'done' ? 'O‘qish kunlari' : 'Tugaydi'}</span><b style="font-size:16px">{b.status === 'done' ? st.readDays : st.eta ? '≈ ' + dshort(st.eta) : '—'}</b></div>
        </div>
      )}

      {b.startedAt && b.status !== 'done' && (
        <div class="card">
          <b>Oxirgi 14 kun</b>
          <div class="bars" style="height:80px;gap:5px">
            {bars.map((v, i) => <div class="bc"><i style={{ height: Math.max(3, (v / mx) * 70) + 'px', background: v ? (i === 13 ? 'var(--ac)' : 'var(--mu2)') : 'var(--line)' }} /></div>)}
          </div>
          <p class="xs muted" style="margin-top:8px">{st.readDays} kun o‘qildi</p>
        </div>
      )}

      <div class="card">
        <b>Eslatmalar</b>
        {(b.notes || []).map((n) => <p class="sm" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--c2);color:var(--tx2);line-height:1.45">{n.text} <span class="xs muted">· {n.at}-{unitOf(b)}</span></p>)}
        <button class="link" style="display:block;margin-top:8px" onClick={() => setSheet('note')}>+ Fikr yozish</button>
      </div>

      {b.status !== 'done' && (
        <div class="row" style="gap:8px">
          <button class="btn2 grow" style="color:#A8D8A0" onClick={() => go('bookdone', b.id)}>Tugatdim</button>
          <button class="btn2 grow" style="color:var(--tx2)" onClick={drop}>{b.status === 'dropped' ? 'Navbatga qaytarish' : 'Tashlab qo‘yish'}</button>
        </div>
      )}

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={{ log: 'Bugun o‘qidim', edit: 'Kitobni tahrirlash', note: 'Fikr yozish' }[sheet]}>
        {sheet === 'log' && <LogSheet initial={b.id} onClose={() => setSheet(null)} />}
        {sheet === 'edit' && <EditSheet b={b} onClose={() => setSheet(null)} home={back} />}
        {sheet === 'note' && <NoteSheet b={b} onClose={() => setSheet(null)} />}
      </Sheet>
    </div>
  );
}

// ---------- Tugatdim ----------
export function BookFinish({ id, back }) {
  const s = useStore();
  const b = s.books.find((x) => x.id === id);
  const [r, setR] = useState(b?.rating || 5);
  const [k, setK] = useState(() => [0, 1, 2].map((i) => b?.takeaways?.[i] || ''));
  const [act, setAct] = useState(b?.action || '');
  if (!b) return null;
  const st = bookStats(b);
  const nth = readingSummary(s).doneYear + 1;
  const save = (toTask) => {
    patchBook(b.id, (x) => { x.status = 'done'; x.finishedAt = dkey(today()); x.rating = r; x.takeaways = k.map((v) => v.trim()); x.action = act.trim(); if (x.total) x.progress = x.total; });
    if (toTask && act.trim()) { addTask(act, null); toast('Amaliy qadam Vazifalarga qo‘shildi'); }
    back();
  };
  return (
    <div class="page">
      <Header onBack={back} title="" />
      <div class="col c" style="gap:6px;margin-bottom:16px">
        <span class="xs" style="color:#A8D8A0;font-weight:700;letter-spacing:.5px">KITOB TUGADI · {today().getFullYear()}-YILDA {nth}-KITOB</span>
        <h2>{b.title}</h2>
        <span class="sm muted">{st.days} kunda{b.total ? ` · ${b.total} ${unitOf(b)}` : ''}</span>
      </div>
      <div class="row" style="justify-content:center;gap:6px;margin-bottom:16px">
        {[1, 2, 3, 4, 5].map((n) => <button class="ibtn" aria-label={n + ' yulduz'} onClick={() => setR(n)} style={{ color: n <= r ? 'var(--ac)' : 'var(--bd)' }}><Icon.star size={34} on /></button>)}
      </div>
      <b>3 ta asosiy fikr</b>
      <p class="sm muted" style="margin:4px 0 8px">Kitobdan nima oldingiz? Bir yildan keyin aynan shu qatorlar esda qoladi.</p>
      {k.map((v, i) => <textarea class="inp area" rows="2" style="margin-bottom:8px" value={v} placeholder={`${i + 1}-fikr…`} onInput={(e) => { const n = [...k]; n[i] = e.currentTarget.value; setK(n); }} aria-label={`${i + 1}-fikr`} />)}
      <b style="display:block;margin-top:8px">Hayotga tatbiq — 1 ta qadam</b>
      <input class="inp" style="width:100%;margin:8px 0 4px" value={act} placeholder="Masalan: har kuni 2 daqiqalik versiyadan boshlash" onInput={(e) => setAct(e.currentTarget.value)} aria-label="Amaliy qadam" />
      <button class="btn1" onClick={() => save(true)}>Saqlash{act.trim() ? ' va qadamni Vazifalarga qo‘shish' : ''}</button>
    </div>
  );
}
