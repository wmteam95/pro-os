import { useState } from 'preact/hooks';
import { useStore, update, uid, today, dkey, WD, PRI, COLORS, ALL_DAYS } from './store.js';
import { Header, ColorPick, Seg, toast } from './ui.jsx';

const CUES = ['Uyg‘onganda', 'Nonushtadan keyin', 'Ishga yo‘lda', 'Ishdan qaytgach', 'Kechki ovqatdan keyin', 'Uxlashdan oldin'];

export default function HabitForm({ id, back, home }) {
  const s = useStore();
  const ex = id && s.habits.find((h) => h.id === id);
  const [f, setF] = useState(() => ex ? { ...ex, days: [...ex.days] } : { name: '', criteria: '', priority: 'B', color: COLORS[0], days: ALL_DAYS.slice(), reminder: null });
  const set = (k, v) => setF({ ...f, [k]: v });

  const save = () => {
    const name = f.name.trim();
    if (!name) return toast('Nomini yozing');
    if (!f.days.length) return toast('Kamida bitta kun tanlang');
    update((st) => {
      if (ex) Object.assign(st.habits.find((h) => h.id === id), { ...f, name, cue: (f.cue || '').trim() });
      else st.habits.push({ ...f, name, cue: (f.cue || '').trim(), id: uid(), archived: false, createdAt: dkey(today()) });
    });
    back();
  };
  const del = () => {
    if (!confirm(`"${ex.name}" va uning barcha tarixi o‘chirilsinmi?`)) return;
    update((st) => {
      st.habits = st.habits.filter((h) => h.id !== id);
      for (const k in st.checks) { delete st.checks[k][id]; if (!Object.keys(st.checks[k]).length) delete st.checks[k]; }
    });
    home();
  };
  const archive = () => { update((st) => { st.habits.find((h) => h.id === id).archived = !ex.archived; }); home(); };
  const move = (dir) => update((st) => {
    const i = st.habits.findIndex((h) => h.id === id);
    let j = i + dir;
    while (j >= 0 && j < st.habits.length && st.habits[j].priority !== st.habits[i].priority) j += dir;
    if (j < 0 || j >= st.habits.length) return;
    [st.habits[i], st.habits[j]] = [st.habits[j], st.habits[i]];
  });
  const togDay = (d) => set('days', f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort());

  return (
    <div class="page">
      <Header onBack={back} title={ex ? 'Habitni tahrirlash' : 'Yangi habit'} right={<button class="tbtn acc" onClick={save}>Saqlash</button>} />
      <label class="fl">Nomi
        <input class="inp" value={f.name} placeholder="Masalan: 20 bet kitob o‘qish" onInput={(e) => set('name', e.currentTarget.value)} style={{ color: f.color }} />
      </label>
      <div class="fl">Qachon / nimadan keyin? (ixtiyoriy)
        <input class="inp" value={f.cue || ''} placeholder="Masalan: Nonushtadan keyin" onInput={(e) => set('cue', e.currentTarget.value)} />
        <div class="chips wrap" style="margin-top:6px">
          {CUES.map((c) => <button class={'chip3' + (f.cue === c ? ' on' : '')} style="--c:var(--ac)" onClick={() => set('cue', f.cue === c ? '' : c)}>{c}</button>)}
        </div>
        <span class="xs muted">Odatni kundalik harakatga bog‘lash uni eslab qolishni osonlashtiradi.</span>
      </div>
      <label class="fl">Mezon (ixtiyoriy) — qachon galochka qo‘yiladi
        <input class="inp" value={f.criteria} placeholder="Masalan: kamida 888 marta" onInput={(e) => set('criteria', e.currentTarget.value)} />
        <span class="xs muted">Son yozilmaydi: bajarildi — galochka, bo‘sh qolsa — bajarilmadi.</span>
      </label>
      <div class="fl">Ustuvorlik
        <Seg items={['A', 'B', 'C'].map((p) => [p, `${PRI[p].label} ×${PRI[p].w}`])} value={f.priority} onChange={(v) => set('priority', v)} />
      </div>
      <div class="fl">Qaysi kunlari
        <div class="days">
          {WD.map((w, i) => <button class={f.days.includes(i) ? 'on' : ''} onClick={() => togDay(i)}>{w}</button>)}
        </div>
        <button class="link" onClick={() => set('days', ALL_DAYS.slice())}>Har kuni</button>
      </div>
      <div class="fl">Eslatma
        <div class="row" style="gap:10px;align-items:center">
          <label class="sw"><input type="checkbox" checked={!!f.reminder} onChange={(e) => set('reminder', e.currentTarget.checked ? '08:00' : null)} /><span>{f.reminder ? 'Yoqilgan' : 'O‘chiq'}</span></label>
          {f.reminder && <input class="inp" type="time" value={f.reminder} onInput={(e) => set('reminder', e.currentTarget.value)} style="width:130px" />}
        </div>
      </div>
      <div class="fl">Rang
        <ColorPick colors={COLORS} value={f.color} onChange={(c) => set('color', c)} />
      </div>
      {ex && (
        <div class="col" style="gap:8px;margin-top:8px">
          <div class="row" style="gap:8px">
            <button class="btn2 grow" onClick={() => move(-1)}>↑ Yuqoriga</button>
            <button class="btn2 grow" onClick={() => move(1)}>↓ Pastga</button>
          </div>
          <button class="btn2" onClick={archive}>{ex.archived ? 'Arxivdan qaytarish' : 'Arxivga olish (tarix saqlanadi)'}</button>
          <button class="btn2 danger" onClick={del}>O‘chirish</button>
        </div>
      )}
    </div>
  );
}
