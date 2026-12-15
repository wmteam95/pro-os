import { addStarterHabits } from './store.js';
import { useStore, today, addDays, dkey, fmtDay, WD, wday, PRI, isSched, cellState, setCell, habitStats, dayScore, weekKey, goalProgress, sortTasks, toggleTask, isDone, setUi } from './store.js';
import { Icon } from './ui.jsx';
import { Tomato, minutesOn, fmtMin } from './Fokus.jsx';
import { useUpdate, downloadUpdate } from './update.js';

function Cell({ h, d, s, fz }) {
  const v = cellState(s, h, d, fz);
  if (!isSched(h, d) && !v) return <span class="cell"><span class="dot" /></span>;
  const isToday = dkey(d) === dkey(today());
  return (
    <button class="cell" aria-label={`${h.name}, ${dkey(d)}`} style={{ color: h.color }} onClick={() => setCell(h, d, v === 'd' ? null : 'd')}>
      {v === 'd' ? <Icon.check size={22} /> : v === 'f' ? <Icon.snow size={18} /> : isToday ? <span class="ring" /> : dkey(d) < h.createdAt ? <span class="dot" /> : <span style="color:var(--bd);display:flex"><Icon.x size={15} /></span>}
    </button>
  );
}

function Acc({ id, ui, title, meta, children, onMore, more }) {
  const open = !!ui[id];
  return (
    <div class="card acc-card">
      <button class="acch" aria-expanded={open} onClick={() => setUi(id, !open)}>
        <b class="grow left">{title}</b>
        <span class="muted sm">{meta}</span>
        <span class={'chev' + (open ? ' on' : '')}><Icon.next size={16} /></span>
      </button>
      {open && <div class="accb">{children}{onMore && <button class="sm muted left" style="display:block;padding:8px 0 2px" onClick={onMore}>{more}</button>}</div>}
    </div>
  );
}

export default function Today({ go }) {
  const s = useStore();
  const t = today();
  const tk = dkey(t);
  const ui = s.settings.ui || {};
  const days = [0, 1, 2].map((i) => addDays(t, -i));
  const sc = dayScore(s, t);
  const all = sortTasks(s.tasks.filter((x) => x.date === tk));
  const doneN = all.filter((x) => x.done).length;
  const open = all.filter((x) => !x.done);
  const starred = all.filter((x) => x.star);
  const top = (starred.length ? starred : open).slice(0, 3);
  const goals = s.goals.filter((g) => g.period === 'week' && g.pkey === weekKey(t));
  const gp = goals.map((g) => goalProgress(g, t));
  const goalsOk = gp.filter((p) => p.ok).length;
  const active = s.habits.filter((h) => !h.archived);
  const reading = s.books.filter((b) => b.status === 'reading');
  const readToday = s.books.reduce((a, b) => a + (b.type !== 'audio' && b.log[tk] > 0 ? b.log[tk] : 0), 0);
  const audioToday = s.books.reduce((a, b) => a + (b.type === 'audio' && b.log[tk] > 0 ? b.log[tk] : 0), 0);
  const up = useUpdate();
  const done = ui.done || {};

  const tiles = [
    ['Odatlar', `${sc.done}/${sc.plan}`, sc.plan && sc.done === sc.plan],
    ['Ishlar', `${doneN}/${all.length}`, all.length && doneN === all.length],
    ['O‘qildi', audioToday && !readToday ? audioToday + ' qism' : readToday + ' bet', readToday + audioToday > 0],
    ['Maqsad', `${goalsOk}/${goals.length}`, goals.length && goalsOk === goals.length],
  ];

  return (
    <div class="page">
      <div class="top">
        <div><h1>Bugun</h1><span class="muted">{fmtDay(t)}</span></div>
        <div class="row" style="gap:8px">
          <button class="ibtn box" aria-label="Fokus" onClick={() => go('fokus')}><Tomato size={24} /></button>
          <button class="ibtn box" aria-label="Sozlamalar" onClick={() => go('settings')}><Icon.gear /></button>
        </div>
      </div>

      <div class="tiles">
        {tiles.map(([l, v, ok]) => <div class={'tile' + (ok ? ' ok' : '')}><b>{v}</b><span>{l}</span></div>)}
      </div>

      {minutesOn(s, tk) > 0 && (
        <button class="card left row" style="gap:10px;align-items:center" onClick={() => go('fokus')}>
          <Tomato size={18} /><b class="grow left">Bugun fokus</b><b class="acc">{fmtMin(minutesOn(s, tk))}</b>
        </button>
      )}
      {up.available && (
        <button class="card left upd" onClick={downloadUpdate}><span class="grow col"><b>{up.latest} tayyor</b><span class="xs muted">Yuklab olib, o‘rnating — ma’lumotlar saqlanadi</span></span><span class="acc sm">Yuklab olish ›</span></button>
      )}

      <Acc id="t" ui={ui} title="Asosiy ishlar" meta={all.length ? `${doneN}/${all.length}` : '—'} onMore={() => go('reja')} more={all.length ? 'Hammasi ›' : 'Vazifa qo‘shish ›'}>
        {all.length === 0 && <div class="muted sm" style="padding:6px 0">Bugunga vazifa yo‘q.</div>}
        {all.length > 0 && open.length === 0 && <div class="sm" style="padding:6px 0;color:#7ED6A0">Hammasi bajarildi ✓</div>}
        {top.map((x) => (
          <button class="todo" onClick={() => toggleTask(x.id)}>
            <span class={'box22' + (x.done ? ' on' : '')}>{x.done && <Icon.check size={14} stroke="#1A1407" w={3.5} />}</span>
            <span class={'grow' + (x.done ? ' done' : '')}>{x.text}</span>
            {x.star && <span class="acc">★</span>}
          </button>
        ))}
      </Acc>

      {reading.length > 0 && (
        <Acc id="b" ui={ui} title="Kitoblar" meta={`${reading.length} ta o‘qilmoqda${readToday + audioToday ? ' · bugun ' + (readToday ? readToday + ' bet' : audioToday + ' qism') : ''}`}>
          {reading.map((b) => (
            <button class="readrow" onClick={() => go('book', b.id)}>
              <span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{b.title}</span>
              <span class="acc sm">{b.total ? Math.round((b.progress / b.total) * 100) + '%' : b.progress} ›</span>
            </button>
          ))}
        </Acc>
      )}

      {goals.length > 0 && (
        <Acc id="g" ui={ui} title="Hafta maqsadlari" meta={`${goalsOk}/${goals.length}`} onMore={() => go('reja')} more="Rejalar ›">
          <div class="chips goalrow">
            {goals.map((g, i) => <span class="chip"><b style={{ color: g.color }}>{gp[i].label}</b><span class="xs muted">{g.name}</span></span>)}
          </div>
        </Acc>
      )}

      <div class="gridhead">
        <span class="grow col"><b>Habitlar</b><span class="xs muted">{sc.done}/{sc.plan} · ball {sc.score}</span></span>
        {days.map((d, i) => <span class="dh"><span>{WD[wday(d)].toUpperCase()}</span><b class={i === 0 ? 'acc' : ''}>{d.getDate()}</b></span>)}
      </div>

      {['A', 'B', 'C'].map((p) => {
        const list = active.filter((h) => h.priority === p);
        if (!list.length) return null;
        const key = 'h' + p;
        const sched = list.filter((h) => isSched(h, t));
        const dn = sched.filter((h) => isDone(s, h, t)).length;
        const full = sched.length > 0 && dn === sched.length;
        const isOpen = full ? done[key] === tk : ui[key] !== false;
        const toggle = () => {
          if (full) setUi('done', { ...done, [key]: isOpen ? null : tk });
          else setUi(key, !isOpen);
        };
        return (
          <div class="sec">
            <button class="sech" aria-expanded={isOpen} onClick={toggle}>
              <i style={{ background: PRI[p].dot }} /><b class="grow left">{PRI[p].title}</b>
              <span class={'xs' + (full ? '' : ' muted')} style={full ? 'color:#7ED6A0' : ''}>{dn}/{sched.length}{full ? ' ✓' : ''}</span>
              <span class={'chev' + (isOpen ? ' on' : '')}><Icon.next size={14} /></span>
            </button>
            {isOpen && list.map((h) => {
              const st = habitStats(s, h, t);
              return (
                <div class="hrow">
                  <button class="hname" onClick={() => go('habit', h.id)}>
                    <span style={{ color: h.color }}>{h.name}</span>
                    <span class="sub"><Icon.flame size={13} /><b class="acc">{st.cur}</b>{h.cue && <span> · {h.cue}</span>}{!st.freezeLeft && <span> · ❄ bu oy ishlatildi</span>}</span>
                  </button>
                  {days.map((d) => <Cell h={h} d={d} s={s} fz={st.fz} />)}
                </div>
              );
            })}
          </div>
        );
      })}
      {active.length === 0 && <div class="empty" style="display:flex;flex-direction:column;gap:12px;align-items:center">Hali odat qo‘shilmagan.<button class="btn2" style="margin:0" onClick={addStarterHabits}>Namuna odatlar bilan boshlash</button></div>}
      <button class="btn2" style="margin-top:4px" onClick={() => go('edit')}><Icon.plus size={18} /> Habit qo‘shish</button>
      <div class="hint">Guruhdagi barcha odatlar bajarilsa, guruh avtomatik yig‘iladi. Har bir habit uchun oyiga bitta o‘tkazib yuborilgan kun avtomatik muzlatiladi (❄).</div>
    </div>
  );
}
