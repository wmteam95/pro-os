import { useState } from 'preact/hooks';
import { Icon, Seg } from './ui.jsx';
import Tasks from './Tasks.jsx';
import Plans from './Plans.jsx';

// Vazifalar va Rejalar bitta joyda: Kun — vazifalar, Hafta/Oy — maqsadlar
let lastTab = 'day';

export default function Reja({ go, back }) {
  const [tab, setTab] = useState(lastTab);
  const pick = (v) => { lastTab = v; setTab(v); };
  return (
    <div class="page">
      <div class="top">
        <div><h1>Reja</h1><span class="muted">Vazifalar va maqsadlar</span></div>
        <button class="tbtn acc row" style="gap:6px;align-items:center" onClick={() => go('review')}><Icon.moon size={18} /> Kunni yopish</button>
      </div>
      <Seg items={[['day', 'Kun'], ['week', 'Hafta'], ['month', 'Oy']]} value={tab} onChange={pick} />
      <div style="height:12px" />
      {tab === 'day' ? <Tasks go={go} embedded /> : <Plans key={tab} go={go} back={back} period={tab} />}
    </div>
  );
}
