import { useState } from 'preact/hooks';
import { useStore, today, addDays, dkey, parse, WD, wday, MON, fmtD, addTask, patchTask, toggleTask, deleteTask, starsOn, sortTasks } from './store.js';
import { Header, Icon, Sheet, toast } from './ui.jsx';

export const dayLabel = (k) => {
  if (!k) return 'Sanasiz';
  const t = dkey(today()), m = dkey(addDays(today(), 1));
  if (k === t) return 'Bugun';
  if (k === m) return 'Ertaga';
  const d = parse(k);
  return `${WD[wday(d)]}, ${fmtD(d)}`;
};

function DateChips({ value, onChange }) {
  const t = dkey(today()), m = dkey(addDays(today(), 1));
  const other = value && value !== t && value !== m;
  return (
    <div class="chips wrap">
      <button class={'chip3' + (value === t ? ' on' : '')} style="--c:var(--ac)" onClick={() => onChange(t)}>Bugun</button>
      <button class={'chip3' + (value === m ? ' on' : '')} style="--c:var(--ac)" onClick={() => onChange(m)}>Ertaga</button>
      <label class={'chip3 datechip' + (other ? ' on' : '')} style="--c:var(--ac)">
        {other ? dayLabel(value) : 'Sana…'}
        <input type="date" value={value || ''} min={t} onInput={(e) => e.currentTarget.value && onChange(e.currentTarget.value)} aria-label="Sana tanlash" />
      </label>
      <button class={'chip3' + (value === null ? ' on' : '')} style="--c:var(--ac)" onClick={() => onChange(null)}>Sanasiz</button>
    </div>
  );
}

export function TaskRow({ x, onOpen, showDate }) {
  const s = useStore();
  const n = (x.moves || []).length;
  const star = () => {
    if (!x.star && x.date && starsOn(s, x.date) >= 3) return toast('Kunga eng muhimi 3 ta bo‘lsin');
    patchTask(x.id, (y) => { y.star = !y.star; });
  };
  return (
    <div class="trow">
      <button class={'box22' + (x.done ? ' on' : '')} aria-label="Bajarildi" onClick={() => toggleTask(x.id)}>{x.done && <Icon.check size={14} stroke="#1A1407" w={3.5} />}</button>
      <button class="grow col left" style="padding:8px 0 8px 10px" onClick={() => onOpen(x)}>
        <span class={x.done ? 'done' : ''}>{x.text}</span>
        {(x.time || n > 0 || showDate) && (
          <span class="xs muted">
            {showDate && x.date ? dayLabel(x.date) : ''}{showDate && x.date && x.time ? ' · ' : ''}{x.time}
            {n > 0 && <span style={{ color: n >= 3 ? '#F4A08A' : 'var(--mu3)' }}>{(x.time || (showDate && x.date)) ? ' · ' : ''}↻{n}</span>}
          </span>
        )}
      </button>
      {!x.done && <button class="ibtn" aria-label="Eng muhim" onClick={star} style={{ color: x.star ? 'var(--ac)' : 'var(--bd)' }}><Icon.star size={20} on={x.star} /></button>}
    </div>
  );
}

export function TaskForm({ x, onClose }) {
  const [text, setText] = useState(x.text);
  const [date, setDate] = useState(x.date);
  const [time, setTime] = useState(x.time || '');
  const n = (x.moves || []).length;
  const save = () => {
    if (!text.trim()) return toast('Matnni yozing');
    patchTask(x.id, (y) => { y.text = text.trim(); y.date = date; y.time = time; if (!date) y.star = false; });
    onClose();
  };
  return (
    <div class="col" style="gap:12px">
      {n >= 3 && (
        <div class="warn">Bu vazifa {n} marta ko‘chirildi. Kerakmi? Unda kichik birinchi qadamga aylantiring — yoki o‘chiring.</div>
      )}
      <input class="inp" value={text} onInput={(e) => setText(e.currentTarget.value)} aria-label="Vazifa matni" />
      <DateChips value={date} onChange={setDate} />
      <label class="fl" style="margin:0">Vaqt (ixtiyoriy)
        <div class="row" style="gap:8px">
          <input class="inp" type="time" value={time} onInput={(e) => setTime(e.currentTarget.value)} style="width:140px" />
          {time && <button class="link" onClick={() => setTime('')}>Olib tashlash</button>}
        </div>
      </label>
      <button class="btn1" onClick={save}>Saqlash</button>
      <button class="btn2 danger" onClick={() => { deleteTask(x.id); onClose(); }}>O‘chirish</button>
    </div>
  );
}

export default function Tasks({ go, embedded }) {
  const s = useStore();
  const t = dkey(today()), m = dkey(addDays(today(), 1));
  const [text, setText] = useState('');
  const [date, setDate] = useState(t);
  const [edit, setEdit] = useState(null);
  const [showDone, setShowDone] = useState(false);
  const open = s.tasks.filter((x) => !x.done);
  const groups = [
    ['Bugun', sortTasks(open.filter((x) => x.date === t)), false],
    ['Ertaga', sortTasks(open.filter((x) => x.date === m)), false],
    ['Keyinroq', open.filter((x) => x.date && x.date > m).sort((a, b) => (a.date < b.date ? -1 : 1)), true],
    ['Sanasiz', open.filter((x) => !x.date), false],
  ];
  const weekAgo = dkey(addDays(today(), -7));
  const done = s.tasks.filter((x) => x.done && (x.doneAt || '') >= weekAgo).sort((a, b) => (a.doneAt < b.doneAt ? 1 : -1));
  const add = () => { if (!text.trim()) return; addTask(text, date); setText(''); };

  return (
    <div class={embedded ? '' : 'page'}>
      {!embedded && (
        <div class="top">
          <h1>Vazifalar</h1>
          <button class="tbtn acc row" style="gap:6px;align-items:center" onClick={() => go('review')}><Icon.moon size={18} /> Kunni yopish</button>
        </div>
      )}

      <div class="card" style="display:flex;flex-direction:column;gap:10px">
        <div class="row" style="gap:8px">
          <input class="inp grow" value={text} placeholder="Yangi vazifa…" onInput={(e) => setText(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Yangi vazifa" />
          <button class="ibtn fill" aria-label="Qo‘shish" onClick={add}><Icon.plus /></button>
        </div>
        <DateChips value={date} onChange={setDate} />
      </div>

      {groups.map(([title, list, showDate]) => list.length > 0 && (
        <div>
          <div class="lbl">{title.toUpperCase()} · {list.length}{(title === 'Bugun' || title === 'Ertaga') ? ` · ★ ${list.filter((x) => x.star).length}/3` : ''}</div>
          {list.map((x) => <TaskRow x={x} showDate={showDate} onOpen={setEdit} />)}
        </div>
      ))}
      {open.length === 0 && <div class="empty">Ochiq vazifa yo‘q.</div>}

      {done.length > 0 && (
        <>
          <button class="lbl row" style="gap:6px" onClick={() => setShowDone(!showDone)}>BAJARILDI (7 KUN) · {done.length} {showDone ? '▴' : '▾'}</button>
          {showDone && done.map((x) => <TaskRow x={x} onOpen={setEdit} />)}
        </>
      )}
      <p class="hint">Bajarilmagan vazifa ertasi kuni o‘zi “Bugun”ga o‘tadi, ↻ — necha marta ko‘chirilgani. ★ — kunning eng muhim 3 ta ishi.</p>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Vazifa">
        {edit && <TaskForm x={edit} onClose={() => setEdit(null)} />}
      </Sheet>
    </div>
  );
}
