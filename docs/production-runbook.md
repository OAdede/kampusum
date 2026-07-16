# Kampüsüm production runbook

## Release gate

1. `npm ci`, `npm test`, `npm run lint`, `npm run typecheck` ve `npm run build` başarılı olmalı.
2. Neon dalında `npx prisma migrate deploy` çalıştırılmalı; ardından `/api/health` `200 {"status":"ok"}` dönmeli.
3. Preview ortamında giriş, onboarding, paylaşım, dosya indirme, etkinlik katılımı, mesaj ve şikâyet akışları kontrol edilmeli.
4. Production dağıtımından sonra `npm run smoke:production` çalıştırılmalı.

## Ücretsiz altyapı sınırları

- Vercel Function gövde sınırı nedeniyle dosyalar 4 MB ile sınırlıdır. Bu sınır kod ve arayüzde aynıdır.
- Vercel Hobby cron sınırı nedeniyle iki günlük görev kullanılır: etkinlik toplama ve bakım/hesap silme/dosya silme.
- Mesajlaşma gerçek zamanlı ücretli servis kullanmaz; görünür sekmede kontrollü ve geri çekilmeli sorgulama yapar.

## Veritabanı yedekleme ve geri yükleme

- Her şema migration'ından önce Neon panelinden restore point veya ayrı bir branch oluştur.
- Migration'ı önce branch üzerinde uygula ve smoke testi çalıştır.
- Geri dönüşte kodu önceki Vercel deployment'ına al; veri kaybı veya uyumsuz migration varsa Neon branch/restore point'i production'a geçir.
- Şema değişiklikleri yalnızca `prisma/migrations` üzerinden uygulanır; production'da `db push` kullanılmaz.

## Sır rotasyonu

1. Yeni anahtarı sağlayıcıda üret.
2. Vercel Production ve Preview ortamlarına ekle.
3. Yeni deployment oluştur ve sağlık/smoke testlerini çalıştır.
4. Eski anahtarı sağlayıcıdan iptal et.

Önerilen periyot: `AUTH_SECRET` ve `CRON_SECRET` 90 gün; LinkedIn, R2 ve e-posta anahtarları 180 gün veya olay sonrası hemen. `AUTH_SECRET` değişimi tüm oturumları ve yeni kanıt imzalarını etkiler; değişim zamanı operasyon kaydına yazılmalıdır.

## İlk gün izleme

- `background_job.dead_letter`: hesap/dosya/etkinlik işlerinin tekrarlar sonunda başarısız olması.
- `cron.fetch_events.failed` ve beş ardışık hata sonrası duran etkinlik kaynakları.
- `health.database_unavailable`, veritabanı bağlantı hataları ve yükselen API 5xx oranı.

Loglarda erişim anahtarı, OAuth tokenı, mesaj metni veya dosya içeriği bulunmamalıdır. Yapılandırılmış olaylar Vercel Runtime Logs üzerinden olay adına göre filtrelenir.

## Olay müdahalesi

1. Etkilenen deployment ve ilk hata zamanını belirle.
2. Veri bütünlüğü riski varsa yazma işlemlerini durdurmak için önceki güvenli deployment'a dön.
3. R2 anahtarı sızdıysa anahtarı iptal et, yenisini oluştur ve yetkisiz nesneleri incele.
4. OAuth sırrı sızdıysa LinkedIn sırrını ve `AUTH_SECRET` değerini döndür; tüm kullanıcıların yeniden giriş yapacağını duyur.
5. Olay sonrası neden, etki, çözüm ve tekrarı önleyen kontrolü kaydet.
