import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const native = Capacitor.isNativePlatform();
let timer = null;

export async function ensurePermission() {
  if (!native) return false;
  try {
    let p = await LocalNotifications.checkPermissions();
    if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
    return p.display === 'granted';
  } catch (e) { return false; }
}

// Barcha eslatmalarni qaytadan rejalashtiradi (har o'zgarishdan keyin, biroz kechiktirib)
export function rescheduleSoon(state) {
  clearTimeout(timer);
  timer = setTimeout(() => reschedule(state), 800);
}

async function reschedule(s) {
  if (!native) return;
  try {
    const ok = await ensurePermission();
    if (!ok) return;
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    const list = [];
    const hm = (t) => t.split(':').map(Number);
    if (s.settings.eveningOn && s.settings.eveningTime) {
      const [hour, minute] = hm(s.settings.eveningTime);
      list.push({ id: 1, title: 'Kunni yopish', body: 'Bugungi ishlarni yakunlang va ertangi Top-3 ni tanlang.', schedule: { on: { hour, minute }, allowWhileIdle: true }, extra: { go: 'review' } });
    }
    if (s.settings.weeklyOn) {
      list.push({ id: 2, title: 'Haftalik xulosa', body: 'Hafta qanday o‘tdi? 2 daqiqada ko‘rib chiqing va kelasi haftani rejalang.', schedule: { on: { weekday: 1, hour: 20, minute: 0 }, allowWhileIdle: true }, extra: { go: 'week' } });
    }
    s.habits.forEach((h, i) => {
      if (h.archived || !h.reminder) return;
      const [hour, minute] = hm(h.reminder);
      const days = h.days && h.days.length < 7 ? h.days : null;
      if (!days) {
        list.push({ id: 1000 + i * 10, title: h.name, body: 'Bugun bajarildimi? Galochka qo‘yishni unutmang.', schedule: { on: { hour, minute }, allowWhileIdle: true }, extra: { go: 'today' } });
      } else {
        // Capacitor: weekday 1 = Yakshanba ... 7 = Shanba; bizda 0 = Dushanba
        days.forEach((wd) => list.push({ id: 1000 + i * 10 + 1 + wd, title: h.name, body: 'Bugun bajarildimi? Galochka qo‘yishni unutmang.', schedule: { on: { weekday: ((wd + 1) % 7) + 1, hour, minute }, allowWhileIdle: true }, extra: { go: 'today' } }));
      }
    });
    const now = new Date();
    const [ph, pm] = hm(s.settings.payRemindTime || '10:00');
    (s.payments || []).forEach((p, i) => {
      if (!p.active || !p.remind) return;
      const [y, m, d] = p.nextDate.split('-').map(Number);
      [[3, '3 kun qoldi'], [1, 'ertaga'], [0, 'bugun']].forEach(([off, txt], k) => {
        const at = new Date(y, m - 1, d - off, ph, pm);
        if (at <= now) return;
        const sum = p.currency === 'USD' ? p.amount + ' $' : Math.round(p.amount).toLocaleString('ru-RU') + ' so‘m';
        list.push({ id: 5000 + i * 3 + k, title: `To‘lov: ${p.name}`, body: `${sum} — to‘lov kuni ${txt}`, schedule: { at, allowWhileIdle: true }, extra: { go: 'money' } });
      });
    });
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  } catch (e) {
    console.warn('notify', e);
  }
}

export function onNotificationTap(cb) {
  if (!native) return;
  LocalNotifications.addListener('localNotificationActionPerformed', (a) => cb(a.notification?.extra?.go));
}
