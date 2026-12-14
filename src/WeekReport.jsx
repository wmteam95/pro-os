import { useState } from 'preact/hooks';
import { useStore, today, addDays, dkey, weekStart, weekKey, isoWeek, fmtShort, habitRate, habitStats, goalProgress, copyGoalsToNext } from './store.js';
import { fmt } from './money.js';
import { Header, Icon, toast } from './ui.jsx';

export default function WeekReport({ back, go }) {
  const s = useStore();
  const t = today();
  const [ws, setWs] = useState(weekStart(t));
  const we = addDays(ws, 6);
  const a = dkey(ws), b = dkey(we);
  const wk = weekKey(ws);
  const inRange = (k) => k && k >= a && k <= b;

  // Habitlar
  const habits = s.habits.filter((h) => !h.archived).map((h) => ({ h, r: habitRate(s, h, ws, we, t), st: habitStats(s, h, t) })).filter((x) => x.r.p !== null);
  const sch = habits.reduce((x, y) => x + y.r.sch, 0), dn = habits.reduce((x, y) => x + y.r.done, 0);
  const hp = sch ? Math.round((dn / sch) * 100) : 0;
  const weak = [...habits].sort((x, y) => x.r.p - y.r.p).slice(0, 3).filter((x) => x.r.p < 100);
  const bestStreak = [...habits].sort((x, y) => y.st.cur - x.st.cur)[0];

  // Vazifalar
  const tDone = s.tasks.filter((x) => x.done && inRange(x.doneAt)).length;
  const tMoved = s.tasks.reduce((n, x) => n + (x.moves || []).filter(inRange).length, 0);
  const stuck = s.tasks.filter((x) => !x.done && (x.moves || []).length >= 3);

  // Maqsadlar
  const goals = s.goals.filter((g) => g.period === 'week' && g.pkey === wk);
  const gOk = goals.filter((g) => goalProgress(g, we < t ? we : t).ok).length;

  // Pul
  const sum = (x, y) => s.expenses.filter((e) => e.date >= x && e.date <= y).reduce((n, e) => n + e.amount, 0);
  const spent = sum(a, b);
  const prev = sum(dkey(addDays(ws, -7)), dkey(addDays(ws, -1)));
  const diff = prev ? Math.round(((spent - prev) / prev) * 100) : null;
  const byCat = {};
  s.expenses.filter((e) => e.date >= a && e.date <= b).forEach((e) => { byCat[e.catId] = (byCat[e.catId] || 0) + e.amount; });
  const topCats = Object.entries(byCat).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([id, v]) => ({ n: s.cats.find((c) => c.id === id)?.name || 'Kategoriyasiz', v }));

  const plan = () => {
    const r = copyGoalsToNext('week', wk);
    toast(r.n ? `${r.n} ta maqsad keyingi haftaga nusxalandi` : 'Keyingi haftada maqsadlar bor');
    go('reja');
  };
  const isCur = dkey(weekStart(t)) === a;

  return (
    <div class="page">
      <Header onBack={back} title="Haftalik xulosa" />
      <div class="row sb" style="align-items:center;margin-bottom:12px">
        <button class="ibtn" aria-label="Oldingi hafta" onClick={() => setWs(addDays(ws, -7))}><Icon.back size={20} /></button>
        <div class="col c"><b>{isoWeek(ws).w}-hafta</b><span class="xs muted">{fmtShort(ws)} – {fmtShort(we)}{isCur ? ' · joriy' : ''}</span></div>
        <button class="ibtn" aria-label="Keyingi hafta" disabled={isCur} style={isCur ? 'opacity:.3' : ''} onClick={() => setWs(addDays(ws, 7))}><Icon.next size={20} /></button>
      </div>

      <div class="card">
        <div class="row sb"><b>Habitlar</b><b class="acc" style="font-size:20px">{hp}%</b></div>
        <div class="bar"><i style={{ width: hp + '%' }} /></div>
        <p class="sm muted" style="margin-top:10px">{dn} / {sch} rejadagi kun bajarildi{bestStreak && bestStreak.st.cur > 0 ? ` · eng uzun streak: ${bestStreak.h.name} (${bestStreak.st.cur})` : ''}</p>
        {weak.length > 0 && (
          <div style="margin-top:10px">
            <span class="xs muted">E’tibor kerak:</span>
            {weak.map((x) => <div class="row sb sm" style="margin-top:6px"><span style={{ color: x.h.color }}>{x.h.name}</span><span class="muted">{x.r.p}%</span></div>)}
          </div>
        )}
      </div>

      <div class="card">
        <b>Vazifalar</b>
        <div class="g3" style="margin:10px 0 0">
          <div class="tile" style="background:var(--c2)"><span class="xs muted">Bajarildi</span><b>{tDone}</b></div>
          <div class="tile" style="background:var(--c2)"><span class="xs muted">Ko‘chirildi</span><b style={{ color: tMoved > tDone ? '#F4A08A' : null }}>{tMoved}</b></div>
          <div class="tile" style="background:var(--c2)"><span class="xs muted">Maqsadlar</span><b>{gOk}/{goals.length}</b></div>
        </div>
        {stuck.length > 0 && <p class="sm" style="margin-top:10px;color:#F4A08A">3+ marta ko‘chirilgan: {stuck.map((x) => x.text).join(', ')}. Bo‘ling yoki o‘chiring.</p>}
      </div>

      <div class="card">
        <div class="row sb"><b>Xarajat</b><b>{fmt(spent)} <span class="muted" style="font-weight:400">so‘m</span></b></div>
        {diff !== null && <p class="sm" style={{ marginTop: '6px', color: diff > 0 ? '#F4A08A' : '#A8D8A0' }}>o‘tgan haftadan {Math.abs(diff)}% {diff > 0 ? 'ko‘p' : 'kam'}</p>}
        {topCats.map((c) => <div class="row sb sm" style="margin-top:8px"><span>{c.n}</span><span class="muted">{fmt(c.v)}</span></div>)}
        {spent === 0 && <p class="sm muted" style="margin-top:6px">Bu hafta xarajat yozilmagan.</p>}
      </div>

      {isCur && <button class="btn1" onClick={plan}><Icon.cal size={18} /> Kelasi haftani rejalash</button>}
    </div>
  );
}
