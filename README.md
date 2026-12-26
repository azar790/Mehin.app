# Mehin — Riyaziyyat

Azərbaycanca, mobil uyğun, bir səhifəli riyaziyyat məşqi. Hər test səkkiz misal növündən seçilmiş on sualdan ibarətdir.

- Toplama, çıxma, naməlum azalan və toplanan, müqayisə və əməli tapma.
- Əməl dairəsinə toxunaraq və ya sürüşdürərək cavab seçimi.
- Başlanğıc (20-yə qədər), orta (100-ə qədər), çətin (1000-ə qədər).
- Hər cavab üçün izah, test sonunda təkrar baxış, səs və nəticələr.
- 8/10 və daha yüksək nəticə uğurlu test sayılır.
- Minlərlə unikal misal deterministik olaraq brauzerdə hazırlanır; bütün əməl suallarının yalnız bir düzgün variantı var.
- Səs seçimi, son misallar, ən yaxşı nəticə və tamamlanmış test sayı localStorage-da saxlanılır. Server və hesab tələb olunmur.

## İşə salmaq

Node.js 20 və ya daha yeni versiya istifadə edin.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Netlify: build command `npm run build`, publish directory `dist`.
Tətbiq əlavə npm kitabxanalarından asılı deyil.
