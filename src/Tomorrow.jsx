import { useState } from 'preact/hooks';
import { useStore, update, uid, today, addDays, dkey, fmtDay, wday, weekKey, goalProgress, sortTodos } from './store.js';
import { Header, Icon, toast } from './ui.jsx';

export default function Tomorrow({ back }) {
  const s = useStore();
  const t = today();
  const tm = addDays(t, 1);
  const tk = dkey(t), mk = dkey(tm);
  const [text, setText] = useState('');
  const [time, setTime] = useState('');
  const list = sortTodos(s.todos[mk] || []);
  const left = (s.todos[tk] || []).filter((x) => !x.done);
  const stars = list.filter((x) => x.star).length;

  const add = (txt, tm2 = '') => {
    const v = (txt ?? text).trim();
    if (!v) return;
    update((st) => { st.todos[mk] = [...(st.todos[mk] || []), { id: uid(), text: v, time: tm2 || time, done: false, star: false }]; });
    if (txt === undefined) { setText(''); setTime(''); }
  };
  const mod = (id, fn) => update((st) => { const x = (st.todos[mk] || []).find((y) => y.id === id); if (x) fn(x, st); });
  const del = (id) => update((st) => { st.todos[mk] = (st.todos[mk] || []).filter((y) => y.id !== id); });
  const star = (x) => {
    if (!x.star && stars >= 3) return toast('Eng muhimlari 3 tadan oshmasin');
    mod(x.id, (y) => { y.star = !y.star; });
  };
  const moveLeft = (x) => update((st) => {
    st.todos[tk] = (st.todos[tk] || []).filter((y) => y.id !== x.id);
    st.todos[mk] = [...(st.todos[mk] || []), { ...x, done: false }];
  });

  // haftalik reja bo'yicha takliflar: ertaga rejalangan yoki hali bajarilmagan "N marta" maqsadlar
  const wk = weekKey(tm);
  const names = new Set(list.map((x) => x.text.toLowerCase()));
  const sugg = s.goals.filter((g) => g.period === 'week' && g.pkey === wk && g.kind === 'count' && !goalProgress(g, t).ok && !names.has(g.name.toLowerCase()))
    .map((g) => ({ g, planned: g.plannedDays?.includes(wday(tm)) }))
    .sort((a, b) => b.planned - a.planned);

  return (
    <div class="page">
      <Header onBack={back} title="" right={<button class="tbtn acc" onClick={back}>Tayyor</button>} />
      <h1>Ertangi reja</h1>
      <p class="muted" style="margin:4px 0 16px">{fmtDay(tm)}</p>

      <div class="row" style="gap:8px">
        <input class="inp grow" value={text} placeholder="Yangi ish qo‘shish…" onInput={(e) => setText(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Yangi ish" />
        <input class="inp" type="time" value={time} onInput={(e) => setTime(e.currentTarget.value)} style="width:104px" aria-label="Vaqt" />
        <button class="ibtn fill" aria-label="Qo‘shish" onClick={() => add()}><Icon.plus /></button>
      </div>

      {sugg.length > 0 && (
        <div class="sugg">
          <span class="xs muted">Haftalik rejadan:</span>
          {sugg.map(({ g, planned }) => <button class="chip2" onClick={() => add(g.name)} style={{ color: g.color }}>+ {g.name}{planned ? ' (rejada)' : ''}</button>)}
        </div>
      )}

      <div class="lbl">ERTANGI ISHLAR · {list.length}</div>
      {list.length === 0 && <div class="empty">Hali ish qo‘shilmagan.</div>}
      {list.map((x) => (
        <div class="trow">
          <span class="grow col"><span>{x.text}</span>{x.time && <span class="xs muted">{x.time}</span>}</span>
          <button class="ibtn" aria-label="Eng muhim" onClick={() => star(x)} style={{ color: x.star ? 'var(--ac)' : 'var(--mu2)' }}><Icon.star size={20} on={x.star} /></button>
          <button class="ibtn" aria-label="O‘chirish" onClick={() => del(x.id)} style="color:var(--mu2)"><Icon.trash size={18} /></button>
        </div>
      ))}

      {left.length > 0 && (
        <div class="card" style="margin-top:16px">
          <b>Bugun bajarilmay qolganlar</b>
          <p class="sm muted" style="margin:4px 0 4px">Ertaga ko‘chirasizmi?</p>
          {left.map((x) => (
            <div class="row sb line"><span>{x.text}</span><button class="mini" onClick={() => moveLeft(x)}>Ko‘chirish</button></div>
          ))}
        </div>
      )}
      <p class="hint">Yulduzcha — kunning eng muhim 3 ta ishi. Ertaga ular "Bugun" ekranida tepada turadi.</p>
    </div>
  );
}
