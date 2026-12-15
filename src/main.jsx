import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { loadState, useStore, rollTasks, today, dkey } from './store.js';
import { rescheduleSoon, onNotificationTap } from './notify.js';
import { Icon, Toaster } from './ui.jsx';
import Today from './Today.jsx';
import HabitDetail from './HabitDetail.jsx';
import HabitForm from './HabitForm.jsx';
import Plans from './Plans.jsx';
import Tasks from './Tasks.jsx';
import Reja from './Reja.jsx';
import Odatlar from './Odatlar.jsx';
import Kitoblar from './Kitoblar.jsx';
import { autoBackup } from './backup.js';
import { Fokus, FokusRun } from './Fokus.jsx';
import Review from './Review.jsx';
import WeekReport from './WeekReport.jsx';
import Settings from './Settings.jsx';
import Money from './Money.jsx';
import { BookDetail, BookFinish } from './Books.jsx';
import { checkUpdate } from './update.js';
import './style.css';

const TABS = [['today', 'Bugun', Icon.sun], ['reja', 'Reja', Icon.list], ['odatlar', 'Odatlar', Icon.trophy], ['kitoblar', 'Kitoblar', Icon.book], ['money', 'Pul', Icon.wallet]];
const ZOOM = { s: 0.9, m: 1, l: 1.12 };
let navRef = null;

function App() {
  const s = useStore();
  const [stack, setStack] = useState([{ name: 'today' }]);
  const cur = stack[stack.length - 1];
  const go = (name, id) => {
    window.scrollTo(0, 0);
    if (TABS.some((t) => t[0] === name)) setStack([{ name: 'today' }, ...(name === 'today' ? [] : [{ name }])]);
    else setStack([...stack, { name, id }]);
  };
  const back = () => { window.scrollTo(0, 0); setStack(stack.length > 1 ? stack.slice(0, -1) : stack); };
  const home = () => setStack([{ name: 'today' }]);
  navRef = { stack, back, go };

  const [, setDay] = useState(dkey(today()));
  useEffect(() => {
    const tick = () => { const k = dkey(today()); setDay((p) => { if (p !== k) rollTasks(); return k; }); };
    const iv = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', tick); };
  }, []);

  useEffect(() => { rescheduleSoon(s); }, [s.habits, s.settings, s.payments]);
  useEffect(() => {
    const el = document.documentElement;
    el.className = 't-' + (s.settings.theme || 'dark');
    el.style.zoom = ZOOM[s.settings.textSize] || 1;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = getComputedStyle(el).getPropertyValue('--bg').trim();
  }, [s.settings.theme, s.settings.textSize]);

  const props = { go, back, home, id: cur.id };
  const screens = { fokus: Fokus, fokusrun: FokusRun, today: Today, reja: Reja, odatlar: Odatlar, kitoblar: Kitoblar, tasks: Tasks, review: Review, week: WeekReport, plans: Plans, settings: Settings, money: Money, habit: HabitDetail, edit: HabitForm, book: BookDetail, bookdone: BookFinish };
  const Screen = screens[cur.name] || Today;
  const tabbed = TABS.some((t) => t[0] === cur.name);

  return (
    <>
      <main class={tabbed ? 'withnav' : ''}><Screen {...props} /></main>
      {tabbed && (
        <nav class="nav">
          {TABS.map(([n, l, I]) => <button class={cur.name === n ? 'on' : ''} onClick={() => go(n)}><I size={22} w={2} />{l}</button>)}
        </nav>
      )}
      <Toaster />
    </>
  );
}

(async () => {
  await loadState();
  rollTasks();
  setTimeout(() => checkUpdate(), 3000);
  setTimeout(() => autoBackup(), 6000);
  render(<App />, document.getElementById('app'));
  if (Capacitor.isNativePlatform()) {
    CapApp.addListener('backButton', () => {
      if (document.querySelector('.sheet-bg')) return document.querySelector('.sheet-bg').click();
      if (navRef && navRef.stack.length > 1) navRef.back(); else CapApp.exitApp();
    });
    onNotificationTap((to) => to && navRef && navRef.go(to));
  }
})();
