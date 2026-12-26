# Mehin — Riyaziyyatı kəşf edək!

Azərbaycanca, mobil uyğun, bir səhifəli riyaziyyat tətbiqi. Hər imtahanda seçilmiş 5, 10 və ya 20 müxtəlif sual təsadüfi qaydada seçilir; eyni və yaxın formatların ardıcıl gəlməməsi üçün seçim balanslaşdırılır.

- Asan: 20-yə qədər toplama, çıxma, naməlumlar və müqayisələr.
- Orta: 99-a qədər toplama, çıxma, naməlumlar və müqayisələr.
- Çətin: 99-a qədər toplama, çıxma, vurma, tam bölmə, naməlumlar və müqayisələr.
- Əməli tapma suallarında böyükdür/kiçikdir üstünlük təşkil edir, bərabərlik daha az gəlir.
- İlk ekranda çətinlik və sual sayını seçib imtahana başlama. Bütün cavabları boş xanaya toxunaraq və ya sürüşdürərək seçmək mümkündür.
- Cavabı təsdiqlədikdə birbaşa növbəti sual açılır. Düzgün/səhv sayı, izahlar və səsli nəticə yalnız testin sonunda göstərilir.
- 80% və daha yüksək nəticə uğurlu test sayılır.
- Minlərlə unikal misal deterministik olaraq brauzerdə hazırlanır; əməl suallarında yalnız bir düzgün variant var.
- Səhv cavablar nəticə səhifəsində ayrıca izah olunur və brauzerin Azərbaycan dili səsi varsa dinlənə bilər.
- Açıq və qaranlıq mövzu, səs seçimi, son misallar, ən yaxşı nəticə və tamamlanmış test sayı localStorage-da saxlanılır.
- Telegram bildirişi Netlify-da saxlanan `TELEGRAM_BOT_TOKEN` secret-i ilə işləyir. Tokeni layihə koduna və repozitoriyaya yazmayın.

## Telegram bildirişi

1. Netlify layihəsinin Environment variables bölməsində `TELEGRAM_BOT_TOKEN` dəyişənini yaradın və BotFather-in verdiyi tam tokeni dəyər kimi əlavə edin.
2. Dəyişəni saxladıqdan sonra Netlify-da yeni deploy edin.
3. Saytda **Valideyn üçün · Telegram** bölməsini açın, qoşulma linkini yaradın və bot söhbətində **Start** basın.
4. Sayta qayıdıb **Start etdim, təsdiqlə** düyməsinə basın. Bölmədə **Bildirişlər aktivdir** görünəndən sonra tamamlanan imtahanların nəticəsi bot söhbətinə göndərilir.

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
