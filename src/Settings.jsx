import { useEffect, useRef, useState } from 'preact/hooks';
import { CapacitorHttp } from '@capacitor/core';
import { useStore, update, getState, replaceState, migrate, dkey, today, fmtK } from './store.js';
import { Header, toast, Icon, Seg } from './ui.jsx';
import { ensurePermission } from './notify.js';
import { checkUpdate, downloadUpdate, useUpdate } from './update.js';
import { saveAndShare } from './files.js';
import { runBackup } from './backup.js';
import { TimerSettings } from './Fokus.jsx';

export const THEMES = [
  { id: 'dark', name: 'Qorong‘i', bg: '#111214', card: '#1C1D21', tx: '#ECECEE', ac: '#F5B642' },
  { id: 'light', name: 'Yorug‘', bg: '#F4F4F2', card: '#FFFFFF', tx: '#1B1C1F', ac: '#C77B00' },
  { id: 'amoled', name: 'AMOLED qora', bg: '#000000', card: '#0E0E10', tx: '#ECECEE', ac: '#F5B642' },
  { id: 'night', name: 'Tungi ko‘k', bg: '#0E1420', card: '#172033', tx: '#E6ECF5', ac: '#7FB2F0' },
];
const VERSION = '1.7.6';
// Loyihalar ro'yxati saytdan olinadi: umaxmudov.uz/loyihalar (categoryId 2 — Android ilovalar)
const LOYIHALAR_URL = 'https://umaxmudov.uz/loyihalar';
const PORTFOLIO_API = 'https://umaxmudov.uz/api/portfolio';
const APP_LOOK = { 'pro-os': ['PO', '#F5B642'], 'kurs-oquvchilar': ['KS', '#0891B2'], 'solar-installer-releases': ['SI', '#CA8A04'] };

async function fetchApps() {
  const r = await CapacitorHttp.get({ url: PORTFOLIO_API, connectTimeout: 15000, readTimeout: 15000 });
  if (r.status !== 200) throw new Error('HTTP ' + r.status);
  const body = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
  const list = body.data.filter((p) => p.categoryId === 2 && p.isVisible !== false && /^https:/.test(p.links?.[0] || '')).map((p) => {
    const url = p.links[0].replace(/\/+$/, '');
    const id = url.split('/').pop();
    const [abbr, color] = APP_LOOK[id] || [p.title.slice(0, 2).toUpperCase(), '#F5B642'];
    return { id, name: p.title, abbr, color, url, tagline: ((p.description || '').match(/^.*?[.!?](?=\s|$)/s) || [p.description || ''])[0].replace(/\.$/, '') };
  });
  if (!list.length) throw new Error('bo‘sh');
  return list;
}

const set = (k, v) => update((st) => { st.settings[k] = v; });
const open = (url) => { window.location.href = url; };

function Row({ icon: I, title, sub, onClick, danger }) {
  return (
    <button class="srow" onClick={onClick}>
      <span class="sico"><I size={19} /></span>
      <span class="grow col left"><span style={danger ? 'color:#F28B8B' : ''}>{title}</span>{sub && <span class="xs muted">{sub}</span>}</span>
      <Icon.next size={18} />
    </button>
  );
}

// ---------- Ko'rinish ----------
function Theme({ s }) {
  return (<>
    <div class="lbl">MAVZU</div>
    <div class="themegrid">
      {THEMES.map((t) => (
        <button class={'themecard' + (s.settings.theme === t.id ? ' on' : '')} onClick={() => set('theme', t.id)}>
          <span class="mini-ui" style={{ background: t.bg }}>
            <span style={{ background: t.tx, width: '50%', height: '7px', borderRadius: '4px', opacity: 0.9 }} />
            <span class="mini-card" style={{ background: t.card }}>
              <span class="row" style="gap:6px;align-items:center"><i style={{ background: t.ac }} /><u style={{ background: t.tx }} /></span>
              <span class="row" style="gap:6px;align-items:center"><i style={{ border: `1.5px solid ${t.tx}`, opacity: 0.5 }} /><u style={{ background: t.tx, opacity: 0.35 }} /></span>
            </span>
            <span style={{ background: t.ac, height: '14px', borderRadius: '5px' }} />
          </span>
          <span class="row sb" style="align-items:center;padding:0 2px">{t.name}{s.settings.theme === t.id && <Icon.check size={16} />}</span>
        </button>
      ))}
    </div>
    <div class="lbl">MATN O‘LCHAMI</div>
    <Seg items={[['s', 'Kichik'], ['m', 'O‘rta'], ['l', 'Katta']]} value={s.settings.textSize || 'm'} onChange={(v) => set('textSize', v)} />
    <div class="list" style="margin-top:16px">
      <div class="li"><span class="grow">Sana formati</span><span class="muted sm">kun.oy.yil — {fmtK(dkey(today()))}</span></div>
      <div class="li"><span class="grow">Hafta boshlanishi</span><span class="muted sm">Dushanba</span></div>
    </div>
  </>);
}

// ---------- Eslatmalar ----------
function Reminders({ s }) {
  return (
    <div class="list">
      <div class="li"><span class="grow">Kechki eslatma: “Kunni yopish”</span>
        <label class="sw"><input type="checkbox" checked={s.settings.eveningOn} onChange={(e) => { set('eveningOn', e.currentTarget.checked); ensurePermission(); }} /><span /></label></div>
      <div class="li"><span class="grow">Kechki eslatma vaqti</span><input class="inp" type="time" value={s.settings.eveningTime} onInput={(e) => set('eveningTime', e.currentTarget.value)} style="width:120px" /></div>
      <div class="li"><span class="grow">Yakshanba 20:00 — haftalik xulosa</span>
        <label class="sw"><input type="checkbox" checked={s.settings.weeklyOn} onChange={(e) => set('weeklyOn', e.currentTarget.checked)} /><span /></label></div>
      <div class="li"><span class="grow">To‘lov eslatmalari vaqti</span><input class="inp" type="time" value={s.settings.payRemindTime} onInput={(e) => set('payRemindTime', e.currentTarget.value)} style="width:120px" /></div>
    </div>
  );
}

// ---------- Arxiv ----------
function Archive({ s, go }) {
  const archived = s.habits.filter((h) => h.archived);
  if (!archived.length) return <div class="empty">Arxivda odat yo‘q. Odat sahifasidan uni arxivga olishingiz mumkin.</div>;
  return <div class="list">{archived.map((h) => <button class="li" onClick={() => go('edit', h.id)}><span class="grow left" style={{ color: h.color }}>{h.name}</span><Icon.next size={18} /></button>)}</div>;
}

// ---------- Kartalar ----------
function Cards({ s }) {
  const [card, setCard] = useState('');
  const cards = s.settings.cards || [];
  const add = () => {
    const n = card.trim();
    if (!n) return;
    if (cards.some((c) => c.toLowerCase() === n.toLowerCase())) return toast('Bunday karta bor');
    update((st) => { st.settings.cards = [...(st.settings.cards || []), n]; });
    setCard('');
  };
  const del = (c) => {
    const used = s.payments.filter((p) => p.card === c).length;
    if (used && !confirm(`"${c}" ${used} ta to‘lovda ishlatilgan. O‘chirilsa, o‘sha to‘lovlardan karta olib tashlanadi. Davom etasizmi?`)) return;
    update((st) => { st.settings.cards = st.settings.cards.filter((x) => x !== c); for (const p of st.payments) if (p.card === c) p.card = ''; });
  };
  return (<>
    <div class="list">
      {cards.map((c) => <div class="li"><span class="grow">{c}</span><span class="xs muted" style="margin-right:8px">{s.payments.filter((p) => p.card === c).length || ''}</span><button class="ibtn muted" aria-label="O‘chirish" onClick={() => del(c)}><Icon.trash size={18} /></button></div>)}
      <div class="li"><input class="inp grow" value={card} placeholder="Karta nomi (masalan: Humo)" onInput={(e) => setCard(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Karta nomi" /><button class="ibtn fill" aria-label="Qo‘shish" style="margin-left:8px" onClick={add}><Icon.plus /></button></div>
    </div>
    <p class="hint">To‘lov qo‘shishda karta shu ro‘yxatdan tanlanadi.</p>
  </>);
}

// ---------- Zaxira ----------
function Backup({ s }) {
  const file = useRef(null);
  const exportData = async () => {
    try { await saveAndShare(`proos-zaxira-${dkey(today())}.json`, JSON.stringify(getState(), null, 1), 'application/json', 'Zaxirani saqlash'); }
    catch (e) { toast('Eksport bekor qilindi'); }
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
  const now = async () => { const r = await runBackup(); toast(r.ok ? `Saqlandi: ${r.where}` : 'Saqlab bo‘lmadi'); };
  const reset = () => {
    if (!confirm('Barcha odatlar, belgilar, rejalar va xarajatlar o‘chiriladi. Ishonchingiz komilmi?')) return;
    replaceState({ v: 1, habits: [], checks: {}, goals: [], todos: {}, tasks: [], cats: [], expenses: [], payments: [], books: [], settings: s.settings });
    toast('Hammasi tozalandi');
  };
  return (<>
    <div class="lbl">AVTOMATIK ZAXIRA</div>
    <div class="list">
      <div class="li"><span class="grow col left">Haftada bir marta<span class="xs muted">{s.settings.backupWhere || 'Documents/ProOS'} papkasiga, oxirgi 4 tasi saqlanadi</span></span>
        <label class="sw"><input type="checkbox" checked={s.settings.autoBackup !== false} onChange={(e) => set('autoBackup', e.currentTarget.checked)} /><span /></label></div>
      <button class="li" onClick={now}><span class="grow left">Hozir zaxiralash</span><span class="xs muted">{s.settings.lastBackup ? 'oxirgisi: ' + fmtK(s.settings.lastBackup) : 'hali yo‘q'}</span></button>
    </div>
    <div class="lbl">QO‘LDA</div>
    <div class="list">
      <button class="li" onClick={exportData}><span class="grow left">Zaxira nusxa olish (JSON)</span><Icon.next size={18} /></button>
      <button class="li" onClick={() => file.current.click()}><span class="grow left">Zaxiradan tiklash</span><Icon.next size={18} /></button>
      <button class="li" onClick={reset}><span class="grow left" style="color:#F28B8B">Hammasini tozalash</span></button>
    </div>
    <input ref={file} type="file" accept="application/json,.json" style="display:none" onChange={importData} />
    <p class="hint">Ma’lumotlar faqat telefoningizda saqlanadi. Telefon almashtirishdan oldin zaxira faylini yangi telefonga o‘tkazing va “Zaxiradan tiklash”ni bosing.</p>
  </>);
}

// ---------- Yangilanish ----------
function Updates() {
  const up = useUpdate();
  return (<>
    <div class="list">
      {up.available
        ? <button class="li" onClick={downloadUpdate}><span class="grow left"><b class="acc">{up.latest}</b> tayyor — yuklab olish</span><Icon.next size={18} /></button>
        : <button class="li" onClick={async () => { const r = await checkUpdate(true); toast(r.error || (r.available ? 'Yangi versiya bor' : 'Sizda eng so‘nggi versiya')); }}><span class="grow left">Yangilanishni tekshirish</span><span class="xs muted">v{VERSION}</span></button>}
    </div>
    <p class="hint">Yangilaganda ma’lumotlaringiz o‘chmaydi.</p>
  </>);
}

// ---------- Dasturlar (faqat Android) ----------
function Apps({ s }) {
  const [st, setSt] = useState({ list: s.settings.appsCache || null, err: false });
  useEffect(() => {
    fetchApps().then((list) => {
      update((x) => { x.settings.appsCache = list; });
      setSt({ list, err: false });
    }).catch(() => setSt((p) => ({ ...p, err: true })));
  }, []);
  const all = <button class="btn2" onClick={() => open(LOYIHALAR_URL)}>Barcha loyihalar</button>;
  if (!st.list) return <><div class="empty">{st.err ? 'Ro‘yxatni yuklab bo‘lmadi. Internetni tekshiring.' : 'Yuklanmoqda…'}</div>{all}</>;
  return (<>
    {st.list.map((a) => {
      const self = a.id === 'pro-os';
      return (
        <div class="card row" style="gap:12px;align-items:center">
          <span class="appico" style={{ background: a.color || '#F5B642' }}>{a.abbr || a.name.slice(0, 2)}</span>
          <span class="grow col left" style="gap:2px"><b>{a.name}</b><span class="sm muted" style="line-height:1.35">{a.tagline || a.desc}</span></span>
          {self ? <span class="xs" style="color:#7ED6A0;font-weight:600">O‘rnatilgan</span>
            : <button class="mini acc" style="height:36px;padding:0 12px" onClick={() => open(a.url + (/github\.com/.test(a.url) ? '/releases/latest' : ''))}>Yuklab olish</button>}
        </div>
      );
    })}
    {st.err && <p class="hint">Internet yo‘q — oxirgi saqlangan ro‘yxat ko‘rsatildi.</p>}
    {all}
  </>);
}

// ---------- Ilova haqida ----------
function About() {
  return (<>
    <div class="card col c" style="gap:6px;padding:24px 16px">
      <span class="appico" style="background:#F5B642;width:64px;height:64px;font-size:18px">PRO</span>
      <b style="font-size:20px;margin-top:6px">Pro OS</b>
      <span class="muted sm">v{VERSION} · shaxsiy rivojlanish ilovasi</span>
    </div>
    <div class="list">
      <div class="li"><span class="grow">Muallif</span><span class="muted sm">Valijon Maxmudov</span></div>
      <button class="li" onClick={() => open('https://t.me/ka_apps')}><span class="grow left">Telegram kanal</span><span class="acc sm">@ka_apps</span></button>
      <button class="li" onClick={() => open('https://github.com/wmteam95/pro-os')}><span class="grow left">Manba kodi (GitHub)</span><Icon.next size={18} /></button>
    </div>
    <p class="hint">Ilova reklamasiz, ro‘yxatdan o‘tishsiz ishlaydi. Ma’lumotlar faqat telefoningizda saqlanadi. Ikonkalar: Lucide (ISC).</p>
  </>);
}

const PAGES = {
  theme: ['Ko‘rinish', Theme], reminders: ['Eslatmalar', Reminders], archive: ['Arxiv', Archive], cards: ['Kartalar', Cards],
  backup: ['Zaxira nusxa', Backup], updates: ['Yangilanish', Updates], apps: ['Dasturlar', Apps], about: ['Ilova haqida', About], timer: ['Taymer shrifti', TimerSettings],
};

export default function Settings({ back, go, id }) {
  const s = useStore();
  const up = useUpdate();
  if (id && PAGES[id]) {
    const [title, P] = PAGES[id];
    return <div class="page"><Header onBack={back} title={title} /><P s={s} go={go} /></div>;
  }
  const th = THEMES.find((t) => t.id === s.settings.theme) || THEMES[0];
  const arch = s.habits.filter((h) => h.archived).length;
  return (
    <div class="page">
      <Header onBack={back} title="Sozlamalar" />
      <div class="sgroup">
        <Row icon={Icon.palette} title="Ko‘rinish" sub={`Mavzu: ${th.name}`} onClick={() => go('settings', 'theme')} />
        <Row icon={Icon.bell} title="Eslatmalar" sub={s.settings.eveningOn ? `Kechki ${s.settings.eveningTime}` : 'O‘chirilgan'} onClick={() => go('settings', 'reminders')} />
        <Row icon={Icon.archive} title="Arxiv" sub={arch ? `${arch} ta odat` : 'Bo‘sh'} onClick={() => go('settings', 'archive')} />
        <Row icon={Icon.card} title="Kartalar" sub={(s.settings.cards || []).join(', ') || 'Qo‘shilmagan'} onClick={() => go('settings', 'cards')} />
        <Row icon={Icon.save} title="Zaxira nusxa" sub={s.settings.lastBackup ? `Oxirgisi: ${fmtK(s.settings.lastBackup)}` : 'Saqlash va tiklash'} onClick={() => go('settings', 'backup')} />
      </div>
      <div class="sgroup">
        <Row icon={Icon.refresh} title="Yangilanish" sub={up.available ? `${up.latest} tayyor` : `Pro OS ${VERSION}`} onClick={() => go('settings', 'updates')} />
        <Row icon={Icon.grid} title="Dasturlar" sub="Boshqa Android ilovalarim" onClick={() => go('settings', 'apps')} />
        <Row icon={Icon.info} title="Ilova haqida" sub="Muallif, Telegram kanal" onClick={() => go('settings', 'about')} />
      </div>
      <p class="hint" style="text-align:center">Pro OS · v{VERSION}</p>
    </div>
  );
}
