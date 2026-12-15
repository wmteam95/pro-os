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
| **Bugun** | Kunning holati: 4 ta ko‘rsatkich, asosiy ishlar, odatlar jadvali. Guruhdagi barcha odatlar bajarilsa, guruh o‘zi yig‘iladi. |
| **Reja** | Kun — vazifalar (eng muhim 3 ta ★, bajarilmagan ish ertasi kuni o‘zi ko‘chadi, “Kunni yopish”). Hafta / Oy — maqsadlar: “3 marta sport”, “butun hafta shirinliksiz”. |
| **Odatlar** | Faqat galochka. Streak, 3 darajali ustuvorlik, oyiga 1 marta avtomatik muzlatish. Statistika va darajalar: 21 kun — Barqaror, 33 — Mustahkam, 66 — O‘zlashtirildi. “Qachon / nimadan keyin” bog‘lanishi. |
| **Kitoblar** | Qog‘oz, elektron va audio kitoblar (bet yoki trek), internetdan qidirish (muallif, muqova, betlar soni o‘zi to‘ladi), yillik maqsad, o‘qish streaki, xulosa. |
| **Fokus** | Pomodoro taymeri: telefon eniga buriladi, raqamli soat ko‘rinishida (4 xil shrift), tanaffusdan keyin “Davom etish”. Kunlik va haftalik fokus statistikasi. |
| **Widget** | Bosh ekranda bugungi odatlar ro‘yxati va bajarilganlar soni. |
| **Pul** | Xarajatlar kategoriya va ikonkalar bilan, Excel’ga (CSV) eksport. Oylik va yillik to‘lovlar (so‘m/dollar), eslatmalar, oldindan to‘lashni belgilash. |
| **Ko‘rinish** | 4 ta mavzu (Qorong‘i, Yorug‘, AMOLED qora, Tungi ko‘k), matn o‘lchami. Sanalar kun.oy.yil ko‘rinishida. |
| **Zaxira** | Haftalik avtomatik zaxira telefon xotirasiga (Documents/ProOS), qo‘lda JSON eksport/import. |
| **Yangilanish** | Yangi versiya chiqsa, ilovaning o‘zida xabar chiqadi. |

## Ma’lumotlar xavfsizligi

- Barcha ma’lumotlar **faqat telefoningizda** saqlanadi. Server, ro‘yxatdan o‘tish va reklama yo‘q.
- Internetga faqat uch holatda chiqadi: yangi versiyani tekshirish, “Dasturlar” sahifasidagi ro‘yxat va kitob qidirish.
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
