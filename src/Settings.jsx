import { useRef, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useStore, update, getState, replaceState, migrate, dkey, today } from './store.js';
import { Header, toast, Icon } from './ui.jsx';
import { ensurePermission } from './notify.js';
import { checkUpdate, downloadUpdate, useUpdate } from './update.js';

export default function Settings({ back, go }) {
  const s = useStore();
  const file = useRef(null);
  const set = (k, v) => update((st) => { st.settings[k] = v; });
  const archived = s.habits.filter((h) => h.archived);
  const up = useUpdate();
  const [card, setCard] = useState('');
  const cards = s.settings.cards || [];
  const addCard = () => {
    const n = card.trim();
    if (!n) return;
    if (cards.some((c) => c.toLowerCase() === n.toLowerCase())) return toast('Bunday karta bor');
    update((st) => { st.settings.cards = [...(st.settings.cards || []), n]; });
    setCard('');
  };
  const delCard = (c) => {
    const used = s.payments.filter((p) => p.card === c).length;
    if (used && !confirm(`"${c}" ${used} ta to‘lovda ishlatilgan. O‘chirilsa, o‘sha to‘lovlardan karta olib tashlanadi. Davom etasizmi?`)) return;
    update((st) => { st.settings.cards = st.settings.cards.filter((x) => x !== c); for (const p of st.payments) if (p.card === c) p.card = ''; });
  };

  const exportData = async () => {
    const name = `proos-zaxira-${dkey(today())}.json`;
    const data = JSON.stringify(getState(), null, 1);
    try {
      if (Capacitor.isNativePlatform()) {
        const r = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8 });
        await Share.share({ title: name, url: r.uri, dialogTitle: 'Zaxirani saqlash' });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        a.download = name; a.click();
      }
    } catch (e) { toast('Eksport bekor qilindi'); }
  };
  const importData = async (e) => {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    try {
      const m = migrate(JSON.parse(await f.text()));
      if (!m) throw new Error('bad');
      if (!confirm('Hozirgi ma’lumotlar zaxiradagisi bilan almashtiriladi. Davom etasizmi?')) return;
      replaceState(m);
      toast('Zaxira tiklandi');
    } catch (err) { toast('Fayl noto‘g‘ri'); }
  };
  const reset = () => {
    if (!confirm('Barcha habitlar, belgilar va rejalar o‘chiriladi. Ishonchingiz komilmi?')) return;
    replaceState({ v: 1, habits: [], checks: {}, goals: [], todos: {}, tasks: [], cats: [], expenses: [], payments: [], settings: s.settings });
    toast('Hammasi tozalandi');
  };

  return (
    <div class="page">
      <Header onBack={back} title="Sozlamalar" />
      <div class="lbl">ESLATMALAR</div>
      <div class="list">
        <div class="li"><span class="grow">Kechki eslatma: “Kunni yopish”</span>
          <label class="sw"><input type="checkbox" checked={s.settings.eveningOn} onChange={(e) => { set('eveningOn', e.currentTarget.checked); ensurePermission(); }} /><span /></label></div>
        <div class="li"><span class="grow">Yakshanba 20:00 — haftalik xulosa</span>
          <label class="sw"><input type="checkbox" checked={s.settings.weeklyOn} onChange={(e) => set('weeklyOn', e.currentTarget.checked)} /><span /></label></div>
        <div class="li"><span class="grow">Kechki eslatma vaqti</span><input class="inp" type="time" value={s.settings.eveningTime} onInput={(e) => set('eveningTime', e.currentTarget.value)} style="width:120px" /></div>
      </div>
      <div class="lbl">KARTALAR</div>
      <div class="list">
        {cards.map((c) => <div class="li"><span class="grow">{c}</span><span class="xs muted" style="margin-right:8px">{s.payments.filter((p) => p.card === c).length || ''}</span><button class="ibtn" aria-label="O‘chirish" style="color:#6E6F77" onClick={() => delCard(c)}><Icon.trash size={18} /></button></div>)}
        <div class="li"><input class="inp grow" value={card} placeholder="Karta nomi (masalan: TEZ, Humo)" onInput={(e) => setCard(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addCard()} aria-label="Karta nomi" /><button class="ibtn fill" aria-label="Qo‘shish" style="margin-left:8px" onClick={addCard}><Icon.plus /></button></div>
      </div>
      <p class="hint" style="margin-top:6px">To‘lov qo‘shishda karta shu ro‘yxatdan tanlanadi.</p>
      {archived.length > 0 && (<>
        <div class="lbl">ARXIV</div>
        <div class="list">{archived.map((h) => <button class="li" onClick={() => go('edit', h.id)}><span class="grow left" style={{ color: h.color }}>{h.name}</span><Icon.next size={18} /></button>)}</div>
      </>)}
      <div class="lbl">YANGILANISH</div>
      <div class="list">
        {up.available
          ? <button class="li" onClick={downloadUpdate}><span class="grow left"><b class="acc">{up.latest}</b> tayyor — yuklab olish</span><Icon.next size={18} /></button>
          : <button class="li" onClick={async () => { const r = await checkUpdate(true); toast(r.error || (r.available ? 'Yangi versiya bor' : 'Sizda eng so‘nggi versiya')); }}><span class="grow left">Yangilanishni tekshirish</span><span class="xs muted">{up.current ? 'v' + up.current : ''}</span></button>}
      </div>
      <div class="lbl">MA’LUMOTLAR</div>
      <div class="list">
        <button class="li" onClick={exportData}><span class="grow left">Zaxira nusxa olish (JSON)</span><Icon.next size={18} /></button>
        <button class="li" onClick={() => file.current.click()}><span class="grow left">Zaxiradan tiklash</span><Icon.next size={18} /></button>
        <button class="li" onClick={reset}><span class="grow left" style="color:#F28B8B">Hammasini tozalash</span></button>
      </div>
      <input ref={file} type="file" accept="application/json,.json" style="display:none" onChange={importData} />
      <p class="hint">Ma’lumotlar faqat telefoningizda saqlanadi. Telefon almashtirishdan oldin zaxira nusxa oling.</p>
      <p class="hint">Pro OS · v1.5</p>
    </div>
  );
}
