import { useState } from 'preact/hooks';
import { useStore, today, addDays, dkey, fmtK, isSched, isDone, pureStreak, TIERS } from './store.js';
import { Icon, Seg } from './ui.jsx';

// Davr bo'yicha bajarilish foizi (bugun hali belgilanmagan bo'lsa hisobga olinmaydi)
function rateFor(s, h, days, t) {
  let sch = 0, done = 0;
  const start = h.createdAt;
  for (let i = 0; i < days; i++) {
    const d = addDays(t, -i);
    const k = dkey(d);
    if (k < start) break;
    if (!isSched(h, d)) continue;
    const v = isDone(s, h, d);
    if (i === 0 && !v) continue;
    sch++; if (v) done++;
  }
  return { sch, done };
}

function Tag({ tier }) {
  if (!tier) return null;
  return <span class="tiertag" style={{ background: tier.color }}>{tier.name}</span>;
}

export default function Odatlar({ go }) {
  const s = useStore();
  const t = today();
  const [per, setPer] = useState(30);
  const active = s.habits.filter((h) => !h.archived);
  const rows = active.map((h) => ({ h, ...pureStreak(s, h, t) }));
  const rr = active.map((h) => rateFor(s, h, per === 0 ? 3650 : per, t));
  const sch = rr.reduce((a, x) => a + x.sch, 0), dn = rr.reduce((a, x) => a + x.done, 0);
  const mastered = s.habits.filter((h) => pureStreak(s, h, t).best >= 66).length;
  const bestCur = rows.reduce((m, r) => Math.max(m, r.cur), 0);
  const top = [...rows].filter((r) => r.cur > 0).sort((a, b) => b.cur - a.cur).slice(0, 10);
  const onWay = rows.filter((r) => r.next && r.cur > 0).sort((a, b) => b.cur / b.next.d - a.cur / a.next.d).slice(0, 5);
  // Eng so'nggi qo'lga kiritilgan daraja
  let last = null;
  for (const r of rows) for (const x of TIERS) { const k = r.reached[x.d]; if (k && (!last || k > last.k || (k === last.k && x.d > last.x.d))) last = { k, x, h: r.h }; }
  const fresh = last && last.k >= dkey(addDays(t, -14));

  return (
    <div class="page">
      <div class="top"><div><h1>Odatlar</h1><span class="muted">Natijalar va yutuqlar</span></div></div>
      <Seg items={[[30, '30 kun'], [90, '90 kun'], [0, 'Hammasi']]} value={per} onChange={setPer} />
      <div class="tiles3">
        <div class="tile"><b>{sch ? Math.round((dn / sch) * 100) : 0}%</b><span>bajarilish</span></div>
        <div class="tile"><b class="acc">{mastered}</b><span>o‘zlashtirildi</span></div>
        <div class="tile"><b>{bestCur}</b><span>eng uzun joriy</span></div>
      </div>

      {fresh && (
        <button class="card left row" style="gap:12px;align-items:center" onClick={() => go('habit', last.h.id)}>
          <span class="medal" style={{ color: last.x.color }}><Icon.medal size={24} /></span>
          <span class="grow col left"><b>Yangi daraja: {last.x.name}</b><span class="sm muted">“{last.h.name}” — {last.x.d} kun uzluksiz · {fmtK(last.k)}</span></span>
        </button>
      )}

      <div class="lbl">ENG UZOQ DAVOM ETAYOTGANLAR</div>
      {top.length === 0 ? <div class="empty">Hali uzluksiz bajarilayotgan odat yo‘q. Bugundan boshlang!</div> : (
        <div class="card" style="padding:4px 16px">
          {top.map((r, i) => (
            <button class="lead" onClick={() => go('habit', r.h.id)}>
              <b class={i < 3 ? 'acc' : 'muted'} style="width:22px">{i + 1}</b>
              <span class="grow col left" style="gap:6px">
                <span class="row" style="gap:4px 8px;align-items:center;flex-wrap:wrap"><span style={{ color: r.h.color, fontWeight: 500 }}>{r.h.name}</span><Tag tier={r.tier} /></span>
                <span class="bar" style="display:block;height:4px;margin:0"><i style={{ width: Math.min(100, (r.cur / 66) * 100) + '%', background: r.h.color }} /></span>
              </span>
              <b style="min-width:58px;text-align:right">{r.cur} kun</b>
            </button>
          ))}
        </div>
      )}

      {onWay.length > 0 && (<>
        <div class="lbl">KEYINGI DARAJA SARI</div>
        <div class="card">
          {onWay.map((r) => (
            <div style="margin-bottom:12px">
              <div class="row sb sm"><span>{r.h.name}</span><span><b>{r.cur}/{r.next.d}</b> <span class="muted">· {r.next.name}</span></span></div>
              <div class="bar" style="height:6px;margin-top:6px"><i style={{ width: (r.cur / r.next.d) * 100 + '%', background: r.next.color }} /></div>
            </div>
          ))}
        </div>
      </>)}

      <div class="card">
        <b>Darajalar</b>
        {TIERS.map((x) => <div class="row sb sm" style="margin-top:10px;align-items:center"><Tag tier={x} /><span class="muted">{x.d} kun uzluksiz</span></div>)}
        <p class="xs muted" style="margin-top:12px;line-height:1.45">Faqat muzlatishsiz, ketma-ket bajarilgan kunlar sanaladi. Daraja bir marta olingach saqlanib qoladi. Tadqiqotlarga ko‘ra yangi odat o‘rtacha 2 oyda (~66 kun) shakllanadi.</p>
      </div>
    </div>
  );
}
