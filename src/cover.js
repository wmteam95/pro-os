// Galereyadan tanlangan muqovani kichraytirib saqlash (internet kerak emas)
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

export function fileToCover(file) {
  return new Promise((ok) => {
    const fr = new FileReader();
    fr.onload = () => shrink(fr.result).then(ok).catch(() => ok(''));
    fr.onerror = () => ok('');
    fr.readAsDataURL(file);
  });
}
