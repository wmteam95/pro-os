import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { getState, update, dkey, today, addDays } from './store.js';

// Haftalik avtomatik zaxira: telefon xotirasidagi Documents/ProOS papkasiga, oxirgi 4 tasi saqlanadi
const DIR = 'ProOS';
const KEEP = 4;

async function writeTo(directory, name, data) {
  try { await Filesystem.mkdir({ path: DIR, directory, recursive: true }); } catch (e) { /* bor */ }
  await Filesystem.writeFile({ path: `${DIR}/${name}`, data, directory, encoding: Encoding.UTF8 });
  try {
    const r = await Filesystem.readdir({ path: DIR, directory });
    const old = r.files.map((f) => f.name || f).filter((n) => /^proos-avto-.*\.json$/.test(n)).sort().reverse().slice(KEEP);
    for (const n of old) await Filesystem.deleteFile({ path: `${DIR}/${n}`, directory });
  } catch (e) { /* tozalash shart emas */ }
}

export async function runBackup() {
  if (!Capacitor.isNativePlatform()) return { ok: false };
  const name = `proos-avto-${dkey(today())}.json`;
  const data = JSON.stringify(getState());
  let where = 'Documents/ProOS';
  try { await Filesystem.requestPermissions(); } catch (e) { /* yangi Android'da shart emas */ }
  try { await writeTo(Directory.Documents, name, data); }
  catch (e) {
    try { await writeTo(Directory.External, name, data); where = 'Android/data/…/ProOS'; }
    catch (e2) { return { ok: false }; }
  }
  update((s) => { s.settings.lastBackup = dkey(today()); s.settings.backupWhere = where; });
  return { ok: true, where };
}

export async function autoBackup() {
  const st = getState().settings;
  if (st.autoBackup === false) return;
  if (st.lastBackup && st.lastBackup > dkey(addDays(today(), -7))) return;
  await runBackup();
}
