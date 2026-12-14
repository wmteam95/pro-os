import { useState } from 'preact/hooks';
import { useStore, update, today, addDays, dkey, fmtDay, addTask, deleteTask, sortTasks } from './store.js';
import { Header, Icon, Sheet } from './ui.jsx';
import { TaskRow, TaskForm } from './Tasks.jsx';

// "Kunni yopish": bajarilmaganlarni hal qilish + ertangi Top-3
export default function Review({ back }) {
  const s = useStore();
  const t = today();
  const tk = dkey(t), mk = dkey(addDays(t, 1));
  const [text, setText] = useState('');
  const [edit, setEdit] = useState(null);
  const left = s.tasks.filter((x) => !x.done && x.date === tk);
  const doneToday = s.tasks.filter((x) => x.done && x.doneAt === tk).length;
  const tomorrow = sortTasks(s.tasks.filter((x) => !x.done && x.date === mk));
  const stars = tomorrow.filter((x) => x.star).length;

  const move = (id, date) => update((st) => {
    const x = st.tasks.find((y) => y.id === id);
    if (!x) return;
    if (date) x.moves = [...(x.moves || []), tk];
    x.date = date; x.star = false;
  });

  return (
    <div class="page">
      <Header onBack={back} title="" right={<button class="tbtn acc" onClick={back}>Tayyor</button>} />
      <h1>Kunni yopish</h1>
      <p class="muted" style="margin:4px 0 16px">{fmtDay(t)} · bugun {doneToday} ta vazifa bajarildi</p>

      <div class="lbl">1. BAJARILMAY QOLGANLAR · {left.length}</div>
      {left.length === 0 && <div class="card muted sm">Bugungi hamma ishlar yopildi.</div>}
      {left.map((x) => (
        <div class="card" style="padding:12px 14px">
          <div class="row sb" style="align-items:center;gap:8px">
            <span class="grow">{x.text}{(x.moves || []).length > 0 && <span class="xs" style={{ color: x.moves.length >= 2 ? '#F4A08A' : 'var(--mu3)' }}> ↻{x.moves.length}</span>}</span>
          </div>
          <div class="row" style="gap:6px;margin-top:10px">
            <button class="mini grow" onClick={() => move(x.id, mk)}>Ertaga</button>
            <button class="mini grow" style="color:var(--tx2)" onClick={() => move(x.id, null)}>Sanasiz</button>
            <button class="mini grow" style="color:#F28B8B" onClick={() => deleteTask(x.id)}>O‘chirish</button>
          </div>
        </div>
      ))}

      <div class="lbl">2. ERTANGI ISHLAR · ★ {stars}/3</div>
      <div class="row" style="gap:8px;margin-bottom:8px">
        <input class="inp grow" value={text} placeholder="Ertaga nima qilasiz?" onInput={(e) => setText(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') { addTask(text, mk); setText(''); } }} aria-label="Ertangi vazifa" />
        <button class="ibtn fill" aria-label="Qo‘shish" onClick={() => { addTask(text, mk); setText(''); }}><Icon.plus /></button>
      </div>
      {tomorrow.length === 0 && <div class="empty">Ertaga uchun hali ish yo‘q.</div>}
      {tomorrow.map((x) => <TaskRow x={x} onOpen={setEdit} />)}
      <p class="hint">Ertangi eng muhim 3 ta ishni ★ bilan belgilang — ertaga ular “Bugun” ekranida tepada turadi.</p>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Vazifa">
        {edit && <TaskForm x={edit} onClose={() => setEdit(null)} />}
      </Sheet>
    </div>
  );
}
