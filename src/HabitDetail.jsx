import { useState } from 'preact/hooks';
import { useStore, today, addDays, dkey, WD, MONC, PRI, habitStats, cellState, isSched, weekStart, setCell } from './store.js';
import { Header, Icon } from './ui.jsx';

const BADGES = [3, 7, 14, 30, 40, 100];

export default function HabitDetail({ id, go, back }) {
  const s = useStore();
  const h = s.habits.find((x) => x.id === id);
  const t = today();
  const [mo, setMo] = useState(new Date(t.getFullYear(), t.getMonth(), 1));
  if (!h) return <div class="page"><Header title="" onBack={back} /><div class="empty">Habit topilmadi</div></div>;
  const st = habitStats(s, h, t);
  const next = BADGES.find((b) => b > st.cur);

  const first = mo;
  const lead = (first.getDay() + 6) % 7;
  const nDays = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let i = 1; i <= nDays; i++) cells.push(new Date(first.getFullYear(), first.getMonth(), i));

  const ws = weekStart(t);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const a = addDays(ws, -7 * (7 - i));
    let sch = 0, done = 0;
    for (let j = 0; j < 7; j++) {
      const d = addDays(a, j);
      if (d > t || !isSched(h, d)) continue;
      const v = cellState(s, h, d, st.fz);
      if (v === 'f') continue;
      sch++; if (v === 'd') done++;
    }
    return { p: sch ? Math.round((done / sch) * 100) : 0, l: `${a.getDate()}.${String(a.getMonth() + 1).padStart(2, '0')}`, cur: i === 7 };
  });

  return (
    <div class="page">
      <Header onBack={back} title="" right={<button class="ibtn" aria-label="Tahrirlash" onClick={() => go('edit', h.id)}><Icon.edit /></button>} />
      <div class="col" style="gap:8px;margin-bottom:16px">
        <span class="pill" style={{ background: PRI[h.priority].dot }}>{PRI[h.priority].label.toUpperCase()} · ×{PRI[h.priority].w}</span>
        <h2 style={{ color: h.color }}>{h.name}</h2>
        <span class="muted">{h.days.length === 7 ? 'Har kuni' : h.days.map((x) => WD[x]).join(', ')}{h.criteria ? ' · ' + h.criteria : ''}{h.reminder ? ' · eslatma ' + h.reminder : ''}</span>
      </div>

      <div class="card" style="display:flex;gap:18px;align-items:center">
        <div class="flamebox"><Icon.flame size={44} /></div>
        <div class="col" style="gap:4px">
          <span class="muted sm">Joriy streak</span>
          <span class="num" style="font-size:36px">{st.cur} <span class="muted" style="font-size:18px;font-weight:500">kun</span></span>
          {next && <span class="acc sm">{next} kunlik nishongacha {next - st.cur} kun</span>}
        </div>
      </div>

      <div class="g3">
        <div class="tile"><span class="muted xs">Eng uzun</span><b>{st.best} kun</b></div>
        <div class="tile"><span class="muted xs">30 kunda</span><b>{st.rate}%</b></div>
        <div class="tile"><span class="muted xs">Jami</span><b>{st.total}</b></div>
      </div>

      <b style="display:block;margin:4px 0 10px">Nishonlar</b>
      <div class="badges">
        {BADGES.map((b) => <span class={'badge' + (st.best >= b ? ' on' : '')}><b>{b}</b><span>kun</span></span>)}
      </div>

      <div class="card">
        <div class="row sb" style="margin-bottom:10px">
          <button class="ibtn" aria-label="Oldingi oy" onClick={() => setMo(new Date(mo.getFullYear(), mo.getMonth() - 1, 1))}><Icon.back size={20} /></button>
          <b>{MONC[mo.getMonth()]} {mo.getFullYear()}</b>
          <button class="ibtn" aria-label="Keyingi oy" onClick={() => setMo(new Date(mo.getFullYear(), mo.getMonth() + 1, 1))}><Icon.next size={20} /></button>
        </div>
        <div class="cal">
          {WD.map((w) => <span class="xs muted c">{w}</span>)}
          {cells.map((d) => {
            if (!d) return <span />;
            const v = cellState(s, h, d, st.fz);
            const fut = d > t;
            const cls = 'cd' + (v === 'd' ? ' d' : v === 'f' ? ' f' : '') + (dkey(d) === dkey(t) ? ' t' : '') + (!isSched(h, d) ? ' off' : '');
            return <button class={cls} style={v === 'd' ? { background: h.color } : null} disabled={fut} onClick={() => setCell(h, d, v === 'd' ? null : 'd')}>{d.getDate()}</button>;
          })}
        </div>
        <div class="row xs muted" style="gap:12px;margin-top:10px"><span><i class="lg" style={{ background: h.color }} />bajarildi</span><span><i class="lg" style="background:#7CC4FA" />muzlatildi</span><span>kunni bosib tuzatish mumkin</span></div>
      </div>

      <div class="card">
        <b>Haftalik bajarilish</b>
        <div class="bars">
          {weeks.map((w) => <div class="bc"><span class="xs muted">{w.p}%</span><i style={{ height: Math.max(4, w.p * 0.8) + 'px', background: w.cur ? 'var(--ac)' : 'var(--bd)' }} /><span class="xs muted">{w.l}</span></div>)}
        </div>
      </div>
    </div>
  );
}
