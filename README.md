# Pro OS

**Shaxsiy rivojlanish uchun minimalistik Android ilova.** Odatlar, kunlik ishlar, haftalik rejalar, xarajatlar, to‘lovlar va kitoblar — hammasi bitta joyda, ortiqcha narsalarsiz.

<p>
  <img src="docs/screens/today.jpg" width="200" alt="Bugun ekrani">
  <img src="docs/screens/books.jpg" width="200" alt="Kitob treker">
  <img src="docs/screens/exp.jpg" width="200" alt="Xarajatlar">
  <img src="docs/screens/pay.jpg" width="200" alt="To‘lovlar">
</p>

> Skrinshotlardagi ma’lumotlar namuna uchun.

## Yuklab olish

1. [Releases](https://github.com/wmteam95/pro-os/releases/latest) sahifasidan **ProOS.apk** faylini telefoningizga yuklab oling.
2. Faylni oching. Android “noma’lum manbadan o‘rnatish”ga ruxsat so‘rasa, ruxsat bering.
3. O‘rnating va oching. Ilova bo‘sh holatda ochiladi: o‘z odatlaringizni qo‘shing yoki **“Namuna odatlar bilan boshlash”** tugmasini bosing.

Talab: Android 8.0 va undan yuqori.

## Imkoniyatlar

| Bo‘lim | Nima qiladi |
|---|---|
| **Odatlar** | Faqat galochka: qildim / qilmadim. Streak, 3 darajali ustuvorlik (Muhim / O‘rta / Past), oyiga 1 marta avtomatik “muzlatish” — bitta o‘tkazib yuborilgan kun streakni uzmaydi. |
| **Bugun ekrani** | 4 ta ko‘rsatkich, yig‘iladigan bo‘limlar. Guruhdagi barcha odatlar bajarilsa, guruh o‘zi yig‘iladi. |
| **Vazifalar** | Kunning eng muhim 3 ishi (★), bajarilmagan ish ertasi kuni o‘zi “Bugun”ga o‘tadi. Kechqurun “Kunni yopish”. |
| **Rejalar** | Haftalik va oylik maqsadlar: “3 marta sport”, “2 kun yugurish” yoki “butun hafta shirinliksiz”. |
| **Xarajatlar** | Kategoriya bo‘yicha tez kiritish, ikonka va ranglar, kun / hafta / oy kesimida hisobot. |
| **To‘lovlar** | Oylik va yillik to‘lovlar, so‘m yoki dollarda. Muddatidan 3 kun, 1 kun oldin va o‘sha kuni eslatma. “To‘landi” bosilsa, xarajatlarga o‘zi yoziladi. |
| **Kitoblar** | Qog‘oz, elektron va audio kitoblar (bet yoki trek bo‘yicha), yillik maqsad, o‘qish streaki, xulosa va amaliy qadam. |
| **Haftalik xulosa** | Yakshanba kuni odatlar, vazifalar va xarajatlar bo‘yicha qisqa hisobot. |
| **Yangilanish** | Yangi versiya chiqsa, ilovaning o‘zida xabar chiqadi. |

## Ma’lumotlar xavfsizligi

- Barcha ma’lumotlar **faqat telefoningizda** saqlanadi. Server, ro‘yxatdan o‘tish va reklama yo‘q.
- Internetga faqat bitta so‘rov ketadi: yangi versiya bor-yo‘qligini shu repodan tekshirish.
- Sozlamalar → **Zaxira nusxa** orqali ma’lumotlarni JSON faylga saqlab, boshqa telefonda tiklash mumkin.
- Yangi versiyani ustidan o‘rnatganda ma’lumotlar o‘chmaydi.

## Texnologiyalar

- [Preact](https://preactjs.com) + [Vite](https://vite.dev) — interfeys
- [Capacitor](https://capacitorjs.com) — Android ilovaga aylantirish, bildirishnomalar
- [Lucide](https://lucide.dev) — ikonkalar (ISC litsenziyasi)
- GitHub Actions — har bir yangilanishda APK avtomatik yig‘iladi va Releases’ga joylanadi

## O‘zingiz yig‘ish

```bash
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

Tayyor fayl: `android/app/build/outputs/apk/debug/app-debug.apk`.
Kompyuterda tekshirish uchun: `npm run dev`.

## Loyiha haqida

Ilova shaxsiy ehtiyoj uchun yaratilgan va AI (Claude) yordamida qurilgan: g‘oyadan birinchi ishlaydigan versiyagacha taxminan bir kun ketgan.
Taklif yoki xatolik bo‘lsa, [Issues](https://github.com/wmteam95/pro-os/issues) bo‘limiga yozing.
