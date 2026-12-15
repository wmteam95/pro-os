import { useEffect, useRef, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { StatusBar } from '@capacitor/status-bar';
import { KeepAwake } from '@capacitor-community/keep-awake';
import fOrb from '@fontsource/orbitron/files/orbitron-latin-800-normal.woff2?url';
import fShare from '@fontsource/share-tech-mono/files/share-tech-mono-latin-400-normal.woff2?url';
import fVt from '@fontsource/vt323/files/vt323-latin-400-normal.woff2?url';
import fMono from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2?url';

// Taymer shriftlari ilova ichida (faqat lotin/raqamlar — hajm kichik bo'lishi uchun)
if (typeof document !== 'undefined' && !document.getElementById('timer-fonts')) {
  const st = document.createElement('style');
  st.id = 'timer-fonts';
  st.textContent = [['Orbitron', fOrb, 800], ['Share Tech Mono', fShare, 400], ['VT323', fVt, 400], ['JetBrains Mono', fMono, 700]]
    .map(([n, u, w]) => `@font-face{font-family:'${n}';src:url(${u}) format('woff2');font-weight:${w};font-display:block}`).join('');
  document.head.appendChild(st);
}
import { useStore, update, uid, today, dkey, addDays, weekStart, WD } from './store.js';
import { Header, Icon, Sheet, toast } from './ui.jsx';

export const TIMER_FONTS = [
  { id: 'digital', name: 'Raqamli soat', css: "'Orbitron', sans-serif", w: 800, ls: '0.02em', k: 1.0 },
  { id: 'board', name: 'Elektron tablo', css: "'Share Tech Mono', monospace", w: 400, ls: '0', k: 0.56 },
  { id: 'retro', name: 'Retro (piksel)', css: "'VT323', monospace", w: 400, ls: '0', scale: 1.25, k: 0.45 },
  { id: 'mono', name: 'Mono', css: "'JetBrains Mono', monospace", w: 700, ls: '-0.03em', k: 0.58 },
];
export const TIMER_COLORS = ['#ECECEE', '#F5B642', '#F26B5B', '#7ED6A0', '#7FB2F0'];
export const fontOf = (id) => TIMER_FONTS.find((f) => f.id === id) || TIMER_FONTS[0];

export function Tomato({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="14" r="8" fill="#F26B5B" />
      <path d="M12 6.5c-1.2-1.6-3-2-4.5-1.5 1 .6 1.6 1.4 1.8 2.3M12 6.5c1.2-1.6 3-2 4.5-1.5-1 .6-1.6 1.4-1.8 2.3M12 6.5V3.5" stroke="#7ED6A0" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  );
}

export const focusOn = (s, k) => (s.focus || []).filter((x) => x.date === k);
export const minutesOn = (s, k) => focusOn(s, k).reduce((a, x) => a + x.min, 0);
export const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} soat${m % 60 ? ' ' + (m % 60) + ' daq' : ''}` : `${m} daq`);
const dots = (n) => Array.from({ length: Math.min(n, 12) }, () => <span class="tdot" />);

// Boshlash uchun sozlamalar (ishlab turgan ekranga uzatiladi)
let runCfg = null;

function StartSheet({ go, onClose }) {
  const s = useStore();
  const tk = dkey(today());
  const open = s.tasks.filter((x) => x.date === tk && !x.done);
  const [task, setTask] = useState('');
  const [work, setWork] = useState(s.settings.focusWork || 25);
  const [brk, setBrk] = useState(s.settings.focusBreak ?? 5);
  const [cnt, setCnt] = useState(s.settings.focusCount || 4);
  const start = () => {
    update((st) => { st.settings.focusWork = work; st.settings.focusBreak = brk; st.settings.focusCount = cnt; });
    const t = open.find((x) => x.id === task);
    runCfg = { work, brk, cnt, taskId: t?.id || '', task: t?.text || '' };
    onClose();
    go('fokusrun');
  };
  return (
    <div class="col" style="gap:14px">
      <div class="fl">Vazifa (ixtiyoriy)
        <select class="inp" value={task} onChange={(e) => setTask(e.currentTarget.value)} aria-label="Vazifa">
          <option value="">— vazifasiz —</option>
          {open.map((x) => <option value={x.id}>{x.text}</option>)}
        </select>
      </div>
      <div class="fl">Ish vaqti
        <div class="grid4">{[25, 45, 60, 90].map((v) => <button class={'pick' + (work === v ? ' on' : '')} onClick={() => setWork(v)}><b>{v}</b> <span class="xs muted">daq</span></button>)}</div>
      </div>
      <div class="fl">Tanaffus
        <div class="grid3">{[[5, '5 daq'], [10, '10 daq'], [0, 'Yo‘q']].map(([v, l]) => <button class={'pick' + (brk === v ? ' on' : '')} onClick={() => setBrk(v)}>{l}</button>)}</div>
      </div>
      <div class="row sb" style="align-items:center"><span>Seanslar soni</span>
        <span class="row" style="gap:10px;align-items:center"><button class="ibtn box" aria-label="Kamaytirish" onClick={() => setCnt(Math.max(1, cnt - 1))}>−</button><b style="min-width:20px;text-align:center">{cnt}</b><button class="ibtn box" aria-label="Ko‘paytirish" onClick={() => setCnt(Math.min(12, cnt + 1))}>+</button></span>
      </div>
      <p class="xs muted" style="line-height:1.45">Telefon eniga buriladi, ekran o‘chmaydi. Tanaffusdan keyin keyingi seans “Davom etish” bosilganda boshlanadi. “Orqaga” — to‘xtatish.</p>
      <button class="btn1 row c" style="gap:8px" onClick={start}><Icon.next size={18} /> Boshlash</button>
    </div>
  );
}

export function Fokus({ go, back }) {
  const s = useStore();
  const t = today();
  const tk = dkey(t);
  const [sheet, setSheet] = useState(false);
  const todayList = focusOn(s, tk);
  const tMin = minutesOn(s, tk);
  const full = todayList.filter((x) => x.full).length;
  const ws = weekStart(t);
  const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(ws, i); const k = dkey(d); return { d, k, m: minutesOn(s, k), n: focusOn(s, k).filter((x) => x.full).length }; });
  const wMin = week.reduce((a, x) => a + x.m, 0), wN = week.reduce((a, x) => a + x.n, 0);
  const max = Math.max(60, ...week.map((x) => x.m));
  const byTask = {};
  for (const x of todayList) { const k = x.task || 'Vazifasiz'; byTask[k] = (byTask[k] || 0) + x.min; }
  const f = fontOf(s.settings.timerFont);
  return (
    <div class="page">
      <Header onBack={back} title="Fokus" />
      <div class="card">
        <span class="sm muted">Bugun fokus bilan ishladingiz</span>
        <div style="font-size:32px;font-weight:700;margin:4px 0">{fmtMin(tMin)}</div>
        <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">{dots(full)}<span class="sm muted" style="margin-left:4px">{full ? `${full} ta seans` : 'Hali seans yo‘q'}</span></div>
        <button class="btn1 row c" style="gap:8px;margin-top:14px" onClick={() => setSheet(true)}><Tomato size={20} /> Fokusni boshlash</button>
      </div>
      <div class="lbl">SHU HAFTA · {wN} SEANS · {fmtMin(wMin).toUpperCase()}</div>
      <div class="card"><div class="wbars">
        {week.map((x) => <div class="wbar"><span class="xs muted">{x.n || ''}</span><i style={{ height: Math.max(4, (x.m / max) * 110) + 'px', background: x.k === tk ? 'var(--ac)' : 'var(--bd)' }} /><span class={'xs ' + (x.k === tk ? 'acc' : 'muted')}>{WD[(x.d.getDay() + 6) % 7]}</span></div>)}
      </div></div>
      {Object.keys(byTask).length > 0 && (<>
        <div class="lbl">BUGUN — VAZIFALAR BO‘YICHA</div>
        <div class="list">{Object.entries(byTask).map(([k, m]) => <div class="li"><span class="grow">{k}</span><b>{fmtMin(m)}</b></div>)}</div>
      </>)}
      <button class="srow" style="background:var(--card);border-radius:16px;margin-top:12px" onClick={() => go('settings', 'timer')}>
        <span class="grow left">Taymer shrifti</span>
        <span style={{ fontFamily: f.css, fontWeight: f.w, color: s.settings.timerColor, fontSize: '18px' }}>25:00</span>
        <Icon.next size={18} />
      </button>
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Fokusni boshlash">{sheet && <StartSheet go={go} onClose={() => setSheet(false)} />}</Sheet>
    </div>
  );
}

// ---------- Taymer shrifti (Sozlamalar sahifasi) ----------
export function TimerSettings({ s }) {
  const set = (k, v) => update((st) => { st.settings[k] = v; });
  return (<>
    <div class="themegrid">
      {TIMER_FONTS.map((f) => (
        <button class={'themecard' + (s.settings.timerFont === f.id ? ' on' : '')} style="background:#000;align-items:center;padding:16px 8px" onClick={() => set('timerFont', f.id)}>
          <span style={{ fontFamily: f.css, fontWeight: f.w, letterSpacing: f.ls, fontSize: (34 * (f.scale || 1)) + 'px', lineHeight: 1, color: s.settings.timerColor }}>24:13</span>
          <span class="sm" style="color:#A1A2AA">{f.name}</span>
        </button>
      ))}
    </div>
    <div class="lbl">RANG</div>
    <div class="row" style="gap:12px">{TIMER_COLORS.map((c) => <button aria-label={'Rang ' + c} class={'swatch' + (s.settings.timerColor === c ? ' on' : '')} style={{ background: c }} onClick={() => set('timerColor', c)} />)}</div>
    <div class="list" style="margin-top:16px">
      <div class="li"><span class="grow">Soniyalarni ko‘rsatish</span><label class="sw"><input type="checkbox" checked={s.settings.timerSeconds !== false} onChange={(e) => set('timerSeconds', e.currentTarget.checked)} /><span /></label></div>
    </div>
    <p class="hint">Fokus ekrani har doim qora fonda — ko‘zni charchatmaydi va batareyani tejaydi. Shriftlar ilova ichida, internetsiz ishlaydi.</p>
  </>);
}

// ---------- Ishlayotgan taymer (eniga, butun ekran) ----------
const NOW = () => Date.now() + (window.__fokusOff || 0); // __fokusOff — faqat avtomatik testlar uchun
const NID = 950;
async function notifyAt(at, title, body) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: NID }] });
    await LocalNotifications.schedule({ notifications: [{ id: NID, title, body, schedule: { at: new Date(at), allowWhileIdle: true } }] });
  } catch (e) { /* ruxsat yo'q */ }
}
const cancelNotify = () => Capacitor.isNativePlatform() && LocalNotifications.cancel({ notifications: [{ id: NID }] }).catch(() => {});
const buzz = () => { try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) { /* */ } };

export function FokusRun({ back }) {
  const s = useStore();
  const cfg = useRef(runCfg || { work: 25, brk: 5, cnt: 4, taskId: '', task: '' }).current;
  const [st, setSt] = useState(() => ({ phase: 'work', n: 1, endAt: NOW() + cfg.work * 60000, left: null, startAt: NOW() }));
  const [, tick] = useState(0);
  const ref = useRef(st);

  const record = (min, full) => {
    if (min < 1) return;
    update((x) => { (x.focus = x.focus || []).push({ id: uid(), date: dkey(today()), min, full, taskId: cfg.taskId, task: cfg.task, at: NOW() }); });
  };

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      ScreenOrientation.lock({ orientation: 'landscape' }).catch(() => {});
      StatusBar.hide().catch(() => {});
      KeepAwake.keepAwake().catch(() => {});
    }
    notifyAt(st.endAt, 'Seans tugadi', 'Barakalla! Tanaffus vaqti.');
    // Faza almashishi (render ichida emas — takroriy yozuvlar bo'lmasligi uchun)
    const step = () => {
      const c = ref.current;
      const t = NOW();
      if (c.left !== null || (c.phase !== 'work' && c.phase !== 'break') || t < c.endAt) return;
      let next;
      if (c.phase === 'work') {
        next = c.n >= cfg.cnt ? { ...c, phase: 'done' } : cfg.brk ? { ...c, phase: 'break', endAt: t + cfg.brk * 60000 } : { ...c, phase: 'wait' };
        ref.current = next;
        record(cfg.work, true); buzz();
        if (next.phase === 'break') notifyAt(next.endAt, 'Tanaffus tugadi', `${c.n + 1}-seansni boshlash uchun “Davom etish”ni bosing`);
        else cancelNotify();
      } else {
        next = { ...c, phase: 'wait' };
        ref.current = next; buzz();
      }
      setSt(next);
    };
    const iv = setInterval(() => { step(); tick((v) => v + 1); }, 250);
    return () => {
      clearInterval(iv);
      const c = ref.current;
      const rem = c.left ?? (c.endAt - NOW());
      if (c.phase === 'work' && rem > 0) record(Math.floor((cfg.work * 60000 - rem) / 60000), false);
      cancelNotify();
      if (Capacitor.isNativePlatform()) {
        ScreenOrientation.unlock().catch(() => {});
        StatusBar.show().catch(() => {});
        KeepAwake.allowSleep().catch(() => {});
      }
    };
  }, []);

  const now = NOW();

  const cont = () => { const next = { phase: 'work', n: st.n + 1, endAt: NOW() + cfg.work * 60000, left: null }; ref.current = next; setSt(next); notifyAt(next.endAt, 'Seans tugadi', 'Barakalla! Tanaffus vaqti.'); };
  const pause = () => {
    if (st.left === null) { const n = { ...st, left: st.endAt - NOW() }; ref.current = n; setSt(n); cancelNotify(); }
    else { const endAt = NOW() + st.left; const n = { ...st, endAt, left: null }; ref.current = n; setSt(n); notifyAt(endAt, st.phase === 'work' ? 'Seans tugadi' : 'Tanaffus tugadi', ''); }
  };

  const ms = Math.max(0, st.left ?? (st.endAt - now));
  const sec = Math.ceil(ms / 1000);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
  const f = fontOf(s.settings.timerFont);
  const showSec = s.settings.timerSeconds !== false;
  const total = (st.phase === 'break' ? cfg.brk : cfg.work) * 60000;
  const pct = st.phase === 'work' || st.phase === 'break' ? 100 - (ms / total) * 100 : 100;
  const label = st.phase === 'work' ? `${cfg.task ? cfg.task + ' · ' : ''}${st.n}-seans` : st.phase === 'break' ? 'Tanaffus' : st.phase === 'wait' ? 'Tanaffus tugadi' : 'Barcha seanslar tugadi';
  const big = st.phase === 'wait' || st.phase === 'done';
  const done = st.phase === 'work' ? st.n - 1 : st.n;

  return (
    <div class="frun">
      <div class="frun-lbl" style={{ color: st.phase === 'break' || st.phase === 'wait' ? '#7ED6A0' : '#A1A2AA' }}>{label}</div>
      <div class="frun-time" style={{ fontFamily: f.css, fontWeight: f.w, letterSpacing: f.ls, color: big ? '#4A4B52' : s.settings.timerColor, fontSize: `min(${((big ? 46 : 88) / ((showSec ? 5 : 2) * (f.k || 0.6))).toFixed(1)}vw, ${big ? 30 : 62}vh)` }}>
        {st.phase === 'done' ? `${cfg.cnt}×${cfg.work}` : showSec ? `${mm}:${ss}` : mm}
      </div>
      <div class="row" style="gap:10px;align-items:center">
        {Array.from({ length: cfg.cnt }, (_, i) => <span class={'tdot' + (i < done ? '' : i === done && st.phase === 'work' ? ' cur' : ' off')} />)}
      </div>
      {!big && <div class="frun-bar"><i style={{ width: pct + '%' }} /></div>}
      {st.phase === 'wait' && (
        <div class="row" style="gap:12px;margin-top:6px">
          <button class="btn1 row c" style="gap:8px;width:auto;padding:0 26px;margin:0" onClick={cont}>Davom etish — {st.n + 1}-seans</button>
          <button class="btn2" style="width:auto;padding:0 22px;margin:0" onClick={back}>Yakunlash</button>
        </div>
      )}
      {st.phase === 'done' && (
        <div class="col c" style="gap:10px"><b style="font-size:18px;color:#7ED6A0">Barakalla! {fmtMin(cfg.cnt * cfg.work)} fokus</b><button class="btn1" style="width:auto;padding:0 30px;margin:0" onClick={back}>Yakunlash</button></div>
      )}
      {!big && <button class="frun-pause" aria-label={st.left === null ? 'Pauza' : 'Davom ettirish'} onClick={pause}>{st.left === null ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg> : <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>}</button>}
      <div class="frun-hint">{st.left !== null ? 'Pauza · ' : ''}Orqaga — to‘xtatish</div>
    </div>
  );
}
