import { useState } from 'preact/hooks';
import { useStore, update, uid, today, dkey, WD, COLORS, weekKey, monthKey, periodDays, shiftKey, goalProgress, toggleGoalMark, copyGoalsToNext, fmtShort, MONC, isoWeek } from './store.js';
import { Header, Icon, Seg, Sheet, ColorPick, toast } from './ui.jsx';
import { BooksPanel } from './Books.jsx';

let lastPeriod = 'week';

function label(period, pkey) {
  const days = periodDays(period, pkey);
  if (period === 'week') return [`${isoWeek(days[0]).w}-hafta`, `${fmtShort(days[0])} – ${fmtShort(days[6])}`];
  return [`${MONC[days[0].getMonth()]} ${days[0].getFullYear()}`, `${fmtShort(days[0])} – ${fmtShort(days[days.length - 1])}`];
}

function GoalForm({ g, period, pkey, onClose }) {
  const [f, setF] = useState(() => g ? { ...g } : { name: '', kind: 'count', target: 3, color: COLORS[3], plannedDays: [] });
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = () => {
    if (!f.name.trim()) return toast('Nomini yozing');
    update((s) => {
      const v = { ...f, name: f.name.trim(), target: Math.max(1, Number(f.target) || 1) };
      if (g) Object.assign(s.goals.find((x) => x.id === g.id), v);
      else s.goals.push({ ...v, id: uid(), period, pkey, marks: [] });
    });
    onClose();
  };
  const del = () => { if (confirm('Maqsad o‘chirilsinmi?')) { update((s) => { s.goals = s.goals.filter((x) => x.id !== g.id); }); onClose(); } };
  const tog = (d) => set('plannedDays', f.plannedDays.includes(d) ? f.plannedDays.filter((x) => x !== d) : [...f.plannedDays, d].sort());
  return (
    <div class="col" style="gap:4px">
      <label class="fl">Nomi<input class="inp" value={f.name} placeholder="Masalan: Gym" onInput={(e) => set('name', e.currentTarget.value)} /></label>
      <div class="fl">Turi
        <Seg items={[['count', 'N marta bajarish'], ['avoid', 'Umuman qilmaslik']]} value={f.kind} onChange={(v) => set('kind', v)} />
      </div>
      {f.kind === 'count' && (
        <label class="fl">Necha marta ({period === 'week' ? 'haftada' : 'oyda'})
          <div class="row" style="gap:8px;align-items:center">
            <button class="ibtn box" onClick={() => set('target', Math.max(1, f.target - 1))}>−</button>
            <b style="font-size:20px;min-width:30px;text-align:center">{f.target}</b>
            <button class="ibtn box" onClick={() => set('target', f.target + 1)}>+</button>
          </div>
        </label>
      )}
      {f.kind === 'count' && period === 'week' && (
        <div class="fl">Rejalangan kunlar (ixtiyoriy)
          <div class="days">{WD.map((w, i) => <button class={f.plannedDays.includes(i) ? 'on' : ''} onClick={() => tog(i)}>{w}</button>)}</div>
        </div>
      )}
      <div class="fl">Rang<ColorPick colors={COLORS} value={f.color} onChange={(c) => set('color', c)} /></div>
      <button class="btn1" onClick={save}>Saqlash</button>
      {g && <button class="btn2 danger" onClick={del}>O‘chirish</button>}
    </div>
  );
}

export default function Plans({ back, go, period: fixed }) {
  const s = useStore();
  const t = today();
  const tk = dkey(t);
  const [view, setView] = useState(fixed || lastPeriod);
  const setPeriod = (v) => { lastPeriod = v; setView(v); };
  const period = fixed || (view === 'books' ? 'week' : view);
  const [keys, setKeys] = useState({ week: weekKey(t), month: monthKey(t) });
  const [sheet, setSheet] = useState(null);
  const pkey = keys[period];
  const goals = s.goals.filter((g) => g.period === period && g.pkey === pkey);
  const days = periodDays(period, pkey);
  const [l1, l2] = label(period, pkey);
  const inPeriod = days.some((d) => dkey(d) === tk);
  const shift = (dir) => setKeys({ ...keys, [period]: shiftKey(period, pkey, dir) });
  const SEG = [['week', 'Hafta'], ['month', 'Oy'], ['books', 'Kitoblar']];
  if (!fixed && view === 'books') return (
    <div class="page">
      <Header onBack={back} title="Rejalar" />
      <Seg items={SEG} value={view} onChange={setPeriod} />
      <div style="height:12px" />
      <BooksPanel go={go} />
    </div>
  );

  const copy = () => {
    const r = copyGoalsToNext(period, pkey);
    toast(r.n ? `${r.n} ta maqsad keyingi ${period === 'week' ? 'haftaga' : 'oyga'} nusxalandi` : 'Keyingi davrda bu maqsadlar allaqachon bor');
    setKeys({ ...keys, [period]: r.next });
  };

  return (
    <div class={fixed ? '' : 'page'}>
      {!fixed && <Header onBack={back} title="Rejalar" right={<button class="ibtn acc" aria-label="Maqsad qo‘shish" onClick={() => setSheet({})}><Icon.plus /></button>} />}
      {!fixed && <Seg items={SEG} value={view} onChange={setPeriod} />}
      <div class="row sb" style="align-items:center;margin:8px 0 12px">
        <button class="ibtn" aria-label="Oldingi" onClick={() => shift(-1)}><Icon.back size={20} /></button>
        <div class="col c"><b>{l1}</b><span class="xs muted">{l2}{inPeriod ? ' · joriy' : ''}</span></div>
        <button class="ibtn" aria-label="Keyingi" onClick={() => shift(1)}><Icon.next size={20} /></button>
      </div>
      {fixed && <button class="btn2" style="margin:0 0 12px" onClick={() => setSheet({})}><Icon.plus size={18} /> {period === 'week' ? 'Haftalik' : 'Oylik'} maqsad qo‘shish</button>}

      {period === 'week' && <button class="card left" style="display:flex;justify-content:space-between;align-items:center" onClick={() => go('week')}><b>Haftalik xulosa</b><span class="muted sm">habitlar, vazifalar, xarajat ›</span></button>}

      {goals.length === 0 && <div class="empty">Bu davr uchun maqsad yo‘q. + tugmasi bilan qo‘shing yoki oldingi davrdan nusxalang.</div>}

      {goals.map((g) => {
        const p = goalProgress(g, t);
        const markedToday = g.marks.includes(tk);
        return (
          <div class="card">
            <div class="row" style="gap:10px;align-items:center">
              <button class="grow col left" onClick={() => setSheet({ g })}>
                <b style={{ color: g.color }}>{g.name}</b>
                <span class="xs muted">{g.kind === 'count' ? `${g.target} marta${g.plannedDays?.length ? ' · ' + g.plannedDays.map((x) => WD[x]).join(' ') : ''}` : p.broken ? `${p.broken} marta buzildi` : 'hali buzilmadi'}</span>
              </button>
              <b style="font-size:18px">{p.label}</b>
              {inPeriod && (
                <button class={'ibtn box' + (markedToday ? (g.kind === 'avoid' ? ' bad' : ' good') : '')} aria-label={g.kind === 'count' ? 'Bugun bajarildi' : 'Bugun buzildi'} onClick={() => toggleGoalMark(g.id, t)} style={{ color: g.kind === 'avoid' ? '#F4B4BC' : g.color }}>
                  {g.kind === 'count' ? <Icon.check size={20} /> : <Icon.x size={18} />}
                </button>
              )}
            </div>
            <div class="bar"><i style={{ width: Math.min(100, (p.n / p.of) * 100) + '%', background: g.color }} /></div>
            {period === 'week' && (
              <div class="wk">
                {days.map((d, i) => {
                  const k = dkey(d);
                  const m = g.marks.includes(k);
                  const cls = m ? (g.kind === 'avoid' ? 'x' : 'd') : g.kind === 'avoid' ? (k <= tk ? 'ok' : '') : g.plannedDays?.includes(i) ? 'p' : '';
                  return <button class={'wd ' + cls} disabled={k > tk} onClick={() => toggleGoalMark(g.id, d)}>{WD[i]}</button>;
                })}
              </div>
            )}
          </div>
        );
      })}

      <div class="row xs muted" style="gap:12px;flex-wrap:wrap;margin:4px 0 16px"><span><i class="lg" style="background:var(--ac)" />bajarildi</span><span><i class="lg" style="background:var(--badbg)" />buzildi</span><span><i class="lg" style="background:var(--goodbg)" />toza kun</span><span><i class="lg pl" />rejalangan</span></div>

      {goals.length > 0 && (
        <div class="card">
          <b>{period === 'week' ? 'Kelasi hafta rejasi' : 'Kelasi oy rejasi'}</b>
          <p class="sm muted">Shu maqsadlarni keyingi davrga nusxalang, keyin sonlarini o‘zgartiring.</p>
          <button class="btn1" onClick={copy}><Icon.copy size={18} /> Keyingi {period === 'week' ? 'haftaga' : 'oyga'} nusxalash</button>
        </div>
      )}

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet?.g ? 'Maqsadni tahrirlash' : 'Yangi maqsad'}>
        {sheet && <GoalForm g={sheet.g} period={period} pkey={pkey} onClose={() => setSheet(null)} />}
      </Sheet>
    </div>
  );
}
