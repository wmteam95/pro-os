import { useEffect, useRef, useState } from 'preact/hooks';
import { ICONS } from './icons.js';

const S = (props) => (
  <svg width={props.size || 22} height={props.size || 22} viewBox="0 0 24 24" fill={props.fill || 'none'} stroke={props.stroke || 'currentColor'} stroke-width={props.w || 2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{props.children}</svg>
);
export const Icon = {
  check: (p) => <S {...p} w={p.w || 3}><path d="M5 12.5l4.5 4.5L19 7.5" /></S>,
  x: (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>,
  plus: (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>,
  back: (p) => <S {...p}><path d="M15 5l-7 7 7 7" /></S>,
  next: (p) => <S {...p}><path d="M9 5l7 7-7 7" /></S>,
  flame: (p) => <S {...p} fill={p.fill || '#F5B642'} stroke="none"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" /></S>,
  snow: (p) => <S {...p} stroke={p.stroke || '#7CC4FA'}><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" /></S>,
  cal: (p) => <S {...p}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></S>,
  moon: (p) => <S {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></S>,
  gear: (p) => <S {...p}><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></S>,
  star: (p) => <S {...p} fill={p.on ? 'currentColor' : 'none'}><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1-4.5-4.2 6.1-.8z" /></S>,
  trash: (p) => <S {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></S>,
  bell: (p) => <S {...p}><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" /></S>,
  edit: (p) => <S {...p}><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /></S>,
  wallet: (p) => <S {...p}><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M16 14.5h2" /></S>,
  list: (p) => <S {...p}><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" /></S>,
  copy: (p) => <S {...p}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></S>,
  sun: (p) => <S {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></S>,
  trophy: (p) => <S {...p}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></S>,
  book: (p) => <S {...p}><path d="M12 6.5v13.5M12 6.5A4.5 4.5 0 0 0 8 4H3v14h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5V4h-5a4.5 4.5 0 0 0-4 2.5z" /></S>,
  medal: (p) => <S {...p}><circle cx="12" cy="15" r="6" /><path d="M8.2 10.3L5 3h4l3 5 3-5h4l-3.2 7.3" /></S>,
  palette: (p) => <S {...p}><circle cx="13.5" cy="6.5" r="1" /><circle cx="17.5" cy="10.5" r="1" /><circle cx="8.5" cy="7.5" r="1" /><circle cx="6.5" cy="12.5" r="1" /><path d="M12 2a10 10 0 0 0 0 20c1 0 2-.8 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A5.7 5.7 0 0 0 22 12c0-5.5-4.5-10-10-10z" /></S>,
  archive: (p) => <S {...p}><rect x="2" y="3" width="20" height="5" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4" /></S>,
  card: (p) => <S {...p}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></S>,
  save: (p) => <S {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></S>,
  refresh: (p) => <S {...p}><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /></S>,
  grid: (p) => <S {...p}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></S>,
  info: (p) => <S {...p}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></S>,
  file: (p) => <S {...p}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5" /></S>,
};

export function Header({ title, onBack, right }) {
  return (
    <div class="hdr">
      {onBack ? <button class="ibtn" aria-label="Orqaga" onClick={onBack}><Icon.back /></button> : <span style="width:44px" />}
      <span class="hdr-t">{title}</span>
      {right || <span style="width:44px" />}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div class="sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet">
        <div class="sheet-h"><span>{title}</span><button class="ibtn" aria-label="Yopish" onClick={onClose}><Icon.x size={20} /></button></div>
        {children}
      </div>
    </div>
  );
}

let toastSet = null;
export function toast(msg) { toastSet && toastSet(msg); }
export function Toaster() {
  const [m, setM] = useState(null);
  const t = useRef(null);
  useEffect(() => { toastSet = (x) => { setM(x); clearTimeout(t.current); t.current = setTimeout(() => setM(null), 2200); }; }, []);
  return m ? <div class="toast">{m}</div> : null;
}

// Uzoq bosish (long-press) + oddiy bosish
export function usePress(onTap, onLong) {
  const t = useRef(null);
  const long = useRef(false);
  const start = () => { long.current = false; t.current = setTimeout(() => { long.current = true; onLong && onLong(); if (navigator.vibrate) navigator.vibrate(20); }, 480); };
  const cancel = () => clearTimeout(t.current);
  return {
    onPointerDown: start,
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (e) => e.preventDefault(),
    onClick: () => { if (!long.current) onTap(); },
  };
}

export function Seg({ items, value, onChange }) {
  return (
    <div class="seg">
      {items.map(([v, l]) => <button class={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

export function ColorPick({ value, onChange, colors }) {
  return (
    <div class="colors">
      {colors.map((c) => <button aria-label={c} class={c === value ? 'on' : ''} style={{ background: c }} onClick={() => onChange(c)} />)}
    </div>
  );
}

// Lucide ikonkasi (kategoriyalar uchun)
export function LIcon({ name, size = 20, color = 'currentColor' }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] || ICONS.tag }} />;
}

// Rangli fon ustidagi kategoriya ikonkasi
export function CatBadge({ cat, size = 34, icon = 18 }) {
  const c = cat?.color || '#8C8D95';
  return <span class="catbadge" style={{ width: size + 'px', height: size + 'px', background: c + '22', color: c }}><LIcon name={cat?.icon || 'tag'} size={icon} /></span>;
}

// Sana maydoni: kun.oy.yil ko'rinishida, bosilganda tizim kalendari ochiladi
export function DateInput({ value, onChange, min, style, label }) {
  const txt = value ? value.split('-').reverse().join('.') : 'Sanani tanlang';
  return (
    <span class="dateinp" style={style}>
      <span class="inp" aria-hidden="true">{txt}</span>
      <input type="date" value={value || ''} min={min} aria-label={label || 'Sana'} onInput={(e) => onChange(e.currentTarget.value)} />
    </span>
  );
}
