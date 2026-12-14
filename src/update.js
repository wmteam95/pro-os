import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { useEffect, useState } from 'preact/hooks';

// GitHub Releases orqali yangi versiyani tekshirish (repo public)
const API = 'https://api.github.com/repos/wmteam95/pro-os/releases/latest';
let info = { checked: false, available: false };
const subs = new Set();
const emit = () => subs.forEach((f) => f({ ...info }));

export async function checkUpdate(manual = false) {
  try {
    const cur = Capacitor.isNativePlatform() ? await App.getInfo() : { build: '0', version: 'web' };
    const r = await fetch(API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    const rel = await r.json();
    // Teg: v1.6.0 -> 10600 (versionCode bilan bir xil sxema); eski "b6" teglar -> 6
    const tag = String(rel.tag_name || '');
    const sv = tag.match(/^v?(\d+)\.(\d+)\.(\d+)$/);
    const build = sv ? Number(sv[1]) * 10000 + Number(sv[2]) * 100 + Number(sv[3]) : Number(tag.replace(/\D/g, '')) || 0;
    const asset = (rel.assets || []).find((a) => a.name.endsWith('.apk'));
    info = { checked: true, current: cur.version, currentBuild: Number(cur.build) || 0, latest: rel.name || rel.tag_name, build, url: asset?.browser_download_url, notes: rel.body || '' };
    info.available = !!info.url && build > info.currentBuild && Capacitor.isNativePlatform();
  } catch (e) {
    info = { ...info, checked: true, error: manual ? 'Internetni tekshiring' : null };
  }
  emit();
  return info;
}

// APK tizim brauzerida yuklanadi; ochilganda Android "Yangilash"ni taklif qiladi
export const downloadUpdate = () => { if (info.url) window.location.href = info.url; };

export function useUpdate() {
  const [v, set] = useState({ ...info });
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return v;
}
