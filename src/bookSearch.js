import { Capacitor, CapacitorHttp } from '@capacitor/core';

// Internetdan kitob qidirish: avval Google Books, natija kam bo'lsa Open Library
const LANG = { en: 'inglizcha', ru: 'ruscha', uz: 'o‘zbekcha', tr: 'turkcha', de: 'nemischa', fr: 'fransuzcha', ar: 'arabcha' };

async function viaFetch(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function viaNative(url) {
  const r = await CapacitorHttp.get({ url, connectTimeout: 12000, readTimeout: 12000 });
  if (r.status !== 200) throw new Error('http ' + r.status);
  return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
}

// Avval oddiy fetch (yangilanish tekshiruvi ham shu yo'l bilan ishlaydi), bo'lmasa native so'rov
async function getJSON(url) {
  try { return await viaFetch(url); } catch (e1) {
    if (!Capacitor.isNativePlatform()) throw e1;
    try { return await viaNative(url); } catch (e2) { throw new Error((e1.message || e1) + ' / ' + (e2.message || e2)); }
  }
}

// Ixtiyoriy Google Books API kaliti (GitHub Secrets → GBOOKS_KEY). Kalitsiz Google tez-tez 429 beradi.
const GKEY = import.meta.env.VITE_GBOOKS_KEY || '';

async function google(q) {
  const d = await getJSON(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12&printType=books${GKEY ? '&key=' + GKEY : ''}`);
  return (d.items || []).map((it) => {
    const v = it.volumeInfo || {};
    const img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '';
    return {
      title: [v.title, v.subtitle].filter(Boolean).join(': '), author: (v.authors || []).join(', '),
      year: (v.publishedDate || '').slice(0, 4), pages: v.pageCount || 0, lang: LANG[v.language] || v.language || '',
      cover: img.replace('http://', 'https://').replace('&edge=curl', ''), src: 'Google Books',
    };
  });
}

const OL_FIELDS = 'title,author_name,first_publish_year,number_of_pages_median,cover_i';
async function openLib(param, q) {
  const d = await getJSON(`https://openlibrary.org/search.json?${param}=${encodeURIComponent(q)}&limit=10&fields=${OL_FIELDS}`);
  return (d.docs || []).map((x) => ({
    title: x.title || '', author: (x.author_name || []).slice(0, 2).join(', '), year: x.first_publish_year ? String(x.first_publish_year) : '',
    pages: x.number_of_pages_median || 0, lang: '', cover: x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : '', src: 'Open Library',
  }));
}

// O‘zbekcha tutuq belgilarini bir xil qilish: ‘ ’ ʻ ʼ ` → '
const norm = (q) => q.replace(/[\u2018\u2019\u02BB\u02BC`´]/g, "'").replace(/\s+/g, ' ').trim();

export class SearchError extends Error {}

export async function searchBooks(query) {
  const q = norm(query);
  const bare = q.replace(/'/g, '');
  const errs = [];
  const safe = (p, name) => p.catch((e) => { errs.push(name + ': ' + (e.message || e)); return []; });
  // Ikkala manba parallel: biri ishlamasa ham ikkinchisi natija beradi
  const [g, o] = await Promise.all([safe(google(q), 'Google'), safe(openLib('q', q), 'OpenLib')]);
  let res = g.concat(o);
  if (!res.length && bare !== q) {
    const [g2, o2] = await Promise.all([safe(google(bare), 'Google'), safe(openLib('title', bare), 'OpenLib')]);
    res = g2.concat(o2);
  }
  if (!res.length && errs.length >= 2) {
    const e = new SearchError(errs.slice(0, 2).join(' · '));
    e.limit = errs.every((x) => x.includes('429'));
    throw e;
  }
  const seen = new Set();
  return res.filter((r) => { const k = (r.title + '|' + r.author).toLowerCase(); if (seen.has(k) || !r.title) return false; seen.add(k); return true; }).slice(0, 15);
}

// Rasmni kichraytirib, JPEG dataURL qilib saqlash (internetsiz ham ko'rinishi uchun)
function shrink(src, maxW = 240) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxW / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = fail;
    img.src = src;
  });
}

export async function downloadCover(url) {
  if (!url) return '';
  try {
    try {
      const r0 = await fetch(url);
      if (r0.ok) {
        const b = await r0.blob();
        const du = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); });
        return await shrink(du);
      }
    } catch (e) { /* native yo'l bilan urinib ko'ramiz */ }
    if (Capacitor.isNativePlatform()) {
      const r = await CapacitorHttp.get({ url, responseType: 'blob' });
      if (r.status !== 200 || !r.data) return '';
      const ct = (r.headers && (r.headers['Content-Type'] || r.headers['content-type'])) || 'image/jpeg';
      return await shrink(`data:${ct};base64,${r.data}`);
    }
    return await shrink(url);
  } catch (e) { return ''; }
}

export function fileToCover(file) {
  return new Promise((ok) => {
    const fr = new FileReader();
    fr.onload = () => shrink(fr.result).then(ok).catch(() => ok(''));
    fr.onerror = () => ok('');
    fr.readAsDataURL(file);
  });
}
