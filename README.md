# Kampüsüm

Kampüsüm; farklı üniversitelerdeki öğrencilerin kendi kampüslerine ait akışı,
etkinlikleri, toplulukları, ders kaynaklarını ve günlük programlarını tek bir
uygulamada buluşturan bağımsız bir öğrenci ağıdır.

[Canlı uygulama](https://kampusum-ecru.vercel.app) ·
[Production sağlık kontrolü](https://kampusum-ecru.vercel.app/api/health)

![Kampüsüm masaüstü görünümü](artifacts/dashboard-desktop-fixed.png)

## Ürün nasıl çalışıyor?

- Kullanıcı LinkedIn OpenID Connect ile güvenli biçimde oturum açar.
- İlk girişte YÖK Atlas tabanlı 227 kurum arasından üniversitesini ve profil
  bilgilerini seçer. LinkedIn girişi kimlik doğrular; öğrencilik durumunu
  doğruladığı iddia edilmez.
- **Kampüsüm** kapsamı kullanıcının seçtiği üniversiteye ait içerikleri,
  **Tüm Kampüsler** kapsamı ise herkese açık rehber ve fırsatları gösterir.
- Kampüs verileri `universityId` ile ayrılır. Yerel içerik ve dosyalarda başka
  kampüslerin verisine erişim hem sorgu hem API yetkilendirme katmanında
  engellenir.
- Kullanıcı etkinlik, topluluk, paylaşım ve kaynak oluşturabilir; bağlantı
  kurduğu kişilerle özel mesajlaşabilir.
- Resmî etkinlik kaynaklarından alınan adaylar doğrudan yayımlanmaz; tekrar
  kontrolünden sonra yönetim onay kuyruğuna düşer.

## Başlıca özellikler

### Öğrenci deneyimi

- Kişisel ders, teslim ve günlük program
- Yerel kampüs akışı ile global rehberlerin birlikte sayfalanması
- Paylaşım, yanıt, beğeni, kaydetme, düzenleme ve silme
- Etkinlik oluşturma, filtreleme, katılım, programa ekleme ve iptal
- Topluluk kurma, yönetme ve üyelik
- Ders kaynağı arama, yükleme, indirme, kaydetme ve paylaşma
- Aynı kampüsteki öğrencileri bölüm ve ortak becerilere göre keşfetme
- Bağlantı isteği, engelleme ve kabul edilmiş bağlantılarla özel mesajlaşma
- Bildirim merkezi, profil düzenleme, veri dışa aktarma ve hesap silme
- İsteğe bağlı `.edu.tr` akademik e-posta doğrulaması

### Güven ve yönetim

- Değişmez şikâyet kanıtı, moderasyon kuyruğu ve denetlenebilir işlem geçmişi
- Kullanıcı, paylaşım, kaynak, etkinlik, topluluk ve iptal hareketlerini bir araya
  getiren platform aktivite kaydı
- Yöneticinin herhangi bir üniversitenin öğrenci akışını salt okunur
  önizleyebilmesi
- Kayıtlı kullanıcı dizini: ad/e-posta/bölüm arama, rol ve hesap durumu
  filtreleme, kampüs kapsamı, sayfalama ve güven/onboarding bilgileri
- Öğrenci, moderatör ve yönetici için sunucu tarafında doğrulanan ayrı yetkiler
- Resmî etkinlik adaylarını onaylama/reddetme ve kaynak sağlık takibi
- Askıya alma, geri yükleme ve arka plan işleriyle güvenli hesap silme
- API girdilerinde Zod doğrulaması, aynı-origin kontrolleri ve Neon tabanlı ortak
  hız sınırı

### Platform

- 227 üniversitelik güncel kampüs kataloğu
- 20 öne çıkan üniversite için doğrulanmış resmî site, öğrenci işleri,
  akademik takvim, kütüphane ve kampüs hizmeti bağlantıları
- Kampüs linki olmayan kurumlarda YÖK Atlas bağlantısı ve katkı çağrısı
- Cloudflare R2 üzerinde kampüs kapsamlı, özel dosya saklama
- Telefon, tablet ve masaüstüne uyumlu arayüz
- Vercel Analytics, Speed Insights, sitemap, robots, PWA manifesti ve sosyal
  paylaşım görseli
- İzole Neon şemasında 20 kullanıcıyla tekrarlanabilir uçtan uca pilot

## Roller ve erişim

| Rol | Görebildiği alan | Yetki sınırı |
| --- | --- | --- |
| `STUDENT` | Kendi kampüsü, global içerik, öğrenci araçları | Kendi kampüsü ve kendi içeriği |
| `MODERATOR` | Moderasyon kuyruğu ve kampüs işlemleri | Atandığı kampüs |
| `ADMIN` | Yönetim merkezi, kullanıcı dizini, tüm kampüsler | Platform geneli |

Menünün gizlenmesi tek başına güvenlik sayılmaz. Korunan sayfalar, veri okuma
fonksiyonları ve her mutasyon API'si rolü ve hesap durumunu sunucuda yeniden
doğrular.

## Teknoloji

- Next.js `16.2.12` App Router ve React `19.2.4`
- Strict TypeScript, Tailwind CSS 4 ve shadcn/ui
- Auth.js v5 ve LinkedIn OpenID Connect
- Prisma `7.8`, `@prisma/adapter-pg` ve Neon PostgreSQL
- Cloudflare R2 / S3 uyumlu dosya API'si
- Zod 4, Vitest 4 ve GitHub Actions
- Vercel Functions, Cron, Analytics ve Speed Insights

## Yerelde hızlı başlangıç

CI ile aynı ortam için Node.js 22 önerilir.

```powershell
git clone https://github.com/OAdede/kampusum.git
Set-Location kampusum
npm ci
Copy-Item .env.example .env
npm run dev
```

Ardından `http://localhost:3000` adresini açın. Harici servis anahtarları
olmadan yalnızca yerel arayüz ve temsilî demo verisiyle çalışmak için
`.env` içinde `ALLOW_DEMO_MODE="true"` bırakılabilir. Bu geri dönüş production
ortamında etkinleşmez ve production yetkilendirmesini zayıflatmaz.

Tam veri akışını çalıştırmak için aşağıdaki servisleri bağlayıp veritabanını
hazırlayın:

```powershell
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Yeni bir Prisma migration'ı yalnızca geliştirme ortamında
`npm run db:migrate` ile oluşturulur. Projede güvenlik amacıyla
`prisma db push` kullanılmaz.

## Ortam değişkenleri

Gerçek değerleri yalnızca yerel `.env` dosyasında veya Vercel Environment
Variables bölümünde saklayın. Secret değerleri Git'e eklemeyin.

| Değişken | Kullanım | Gerekli mi? |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Uygulamanın herkese açık kök adresi | Evet |
| `AUTH_URL` | Auth.js kök adresi | Evet |
| `AUTH_SECRET` | Oturum imzalama anahtarı | Evet |
| `AUTH_LINKEDIN_ID` | LinkedIn uygulama Client ID | Canlı giriş için |
| `AUTH_LINKEDIN_SECRET` | LinkedIn uygulama Client Secret | Canlı giriş için |
| `DATABASE_URL` | Neon pooled PostgreSQL bağlantısı | Gerçek veri için |
| `R2_ACCOUNT_ID` | Cloudflare hesap kimliği | Dosya yükleme için |
| `R2_ACCESS_KEY_ID` | R2 S3 erişim anahtarı | Dosya yükleme için |
| `R2_SECRET_ACCESS_KEY` | R2 S3 gizli anahtarı | Dosya yükleme için |
| `R2_BUCKET_NAME` | Özel R2 bucket adı | Dosya yükleme için |
| `CRON_SECRET` | Cron rotalarının Bearer anahtarı | Canlı cron için |
| `ERROR_ALERT_WEBHOOK_URL` | Kritik sunucu hataları için HTTPS webhook | Hayır |
| `ACADEMIC_EMAIL_ENABLED` | Akademik e-posta özelliği anahtarı | Hayır |
| `BREVO_API_KEY` | Brevo gönderim anahtarı | E-posta açıksa |
| `EMAIL_FROM` | Brevo'da doğrulanmış gönderici | E-posta açıksa |
| `EMAIL_FROM_NAME` | Gönderici görünen adı | Hayır |
| `ALLOW_DEMO_MODE` | Servissiz yerel demo geri dönüşü | Yalnızca yerelde |
| `DEMO_STUDENT_SDU_PASSWORD_HASH` | SDÜ tanıtım hesabı parola özeti | Tanıtım girişi için |
| `DEMO_STUDENT_ODTU_PASSWORD_HASH` | ODTÜ tanıtım hesabı parola özeti | Tanıtım girişi için |

Güçlü Auth.js anahtarı üretmek için:

```powershell
npx auth secret
```

## Servis kurulumu

### LinkedIn OpenID Connect

LinkedIn Developer Portal'da uygulama oluşturun ve **Sign In with LinkedIn
using OpenID Connect** ürününü etkinleştirin. Yetkili callback adresleri:

- Yerel: `http://localhost:3000/api/auth/callback/linkedin`
- Canlı: `https://alan-adiniz.com/api/auth/callback/linkedin`

Client ID ve Client Secret değerlerini ilgili Auth.js ortam değişkenlerine
ekleyin. LinkedIn temel profil, e-posta ve fotoğraf sağlar; eğitim geçmişi
gelmediği için üniversite seçimi kullanıcı beyanıdır.

### Neon ve Prisma

Neon'da PostgreSQL projesi oluşturup pooled connection string değerini
`DATABASE_URL` olarak kaydedin. Prisma Console'da ayrı bir veritabanı oluşturmak
gerekmez; Prisma bu projede ORM, migration ve type-safe sorgu katmanıdır.

`npm run db:seed` idempotent olarak şunları kurar:

- 227 üniversitelik katalog
- Sistem editörü ve gerçek kaynaklara yönlenen global başlangıç rehberleri
- 20 üniversite için resmî bağlantı setleri
- SDÜ resmî etkinlik kaynağı

Seed sahte öğrenci, katılım, paylaşım, etkinlik veya topluluk üretmez.

### Cloudflare R2

Cloudflare Dashboard'da özel bir R2 bucket ve yalnızca bu bucket için
**Object Read & Write** yetkili S3 API token oluşturun. Public development URL
kapalı tutulmalıdır. Dosyalar yalnızca uygulamanın korunan `/api/files/...`
rotasından oturum ve kampüs kontrolü sonrasında sunulur.

Dosya API'si dosya adı, boyut, uzantı, MIME türü ve gerçek dosya imzasını
doğrular; kabul edilen dosyalar en fazla 10 MB olabilir.

### Akademik e-posta

Brevo'da gönderici adresini doğrulayın; API anahtarını ve göndericiyi Vercel'e
ekleyin. Gerçek gönderim testi başarılı olduktan sonra
`ACADEMIC_EMAIL_ENABLED=true` yapın. Bağlantılar 30 dakika geçerli ve tek
kullanımlıdır; veritabanında yalnızca SHA-256 özeti saklanır.

### Vercel Cron

`vercel.json` her gün iki korumalı işi tetikler:

- `03:15 UTC` — `/api/cron/fetch-events`
- `03:45 UTC` — `/api/cron/process-jobs`

`CRON_SECRET` en az 16 karakter olmalıdır. Rotalar doğru
`Authorization: Bearer ...` başlığı olmadan çalışmaz.

### Hata izleme

Yapılandırılmış sunucu olayları Vercel Runtime Logs ekranına JSON olarak
yazılır. İsteğe bağlı `ERROR_ALERT_WEBHOOK_URL` ayarlanırsa `error`
seviyesindeki olaylar, yanıtı geciktirmeden HTTPS webhook'a da bildirilir.
Bildirim yalnızca olay adını, ortamı ve hata türü/kodunu taşır; ham hata
mesajı veya kullanıcı verisi göndermez. Aynı olay beş dakikalık pencerede
tek kez bildirilir.

## Tanıtım öğrenci hesapları

`/tanitim-girisi`, LinkedIn akışını değiştirmeden SDÜ ve ODTÜ için iki kontrollü
`STUDENT` hesabıyla öğrenci arayüzünü göstermeyi sağlar. Hesaplar yönetim
menülerine erişemez; oturum HttpOnly cookie ile 8 saat sürer ve giriş hız
sınırına tabidir.

Parolaların düz metnini değil, üretilen özetlerini ortam değişkenlerine ekleyin:

```powershell
npm run demo:hash-password -- "en-az-12-karakterlik-parola"
npm run db:demo-students
```

Tanıtım hesapları ana `db:seed` işleminden ayrıdır ve yalnızca kontrollü sunum
ve ürün testi için kurulmalıdır.

## Kalite, test ve canlıya çıkış

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

GitHub Actions aynı kontrolleri Node.js 22 üzerinde ve production demo modu
kapalıyken çalıştırır. Canlı dağıtımdan sonra:

```powershell
npm run smoke:production -- https://kampusum-ecru.vercel.app
```

Daha kapsamlı doğrulamalar:

```powershell
npm run pilot:production
npm run pilot:authenticated
```

`pilot:authenticated`, geçici ve izole bir Neon şeması oluşturur; 20 kullanıcı
ile gerçek HTTP okuma/yazma sınırlarını doğruladıktan sonra bu şemayı siler.

## Yararlı komutlar

```powershell
npm run dev                  # geliştirme sunucusu
npm run dev:fresh            # Next.js önbelleğini temizleyip başlat
npm run build                # production derlemesi
npm run lint                 # ESLint
npm run typecheck            # TypeScript
npm run test                 # Vitest
npm run db:generate          # Prisma Client üret
npm run db:migrate           # geliştirme migration'ı oluştur/uygula
npm run db:migrate:deploy    # mevcut migration'ları uygula
npm run db:seed              # katalog, rehber, link ve kaynak seed'i
npm run db:demo-students     # kontrollü tanıtım öğrencilerini kur
npm run db:studio            # Prisma Studio
```

Proje klasörünün adı veya konumu değişirse Turbopack eski mutlak yolu
önbellekte tutabilir. Bu durumda bir kez `npm run dev:fresh` çalıştırın.

## Proje yapısı

```text
src/app/                    sayfalar ve API route'ları
src/components/             arayüz bileşenleri
src/hooks/                  istemci etkileşimleri
src/lib/                    auth, Prisma, R2, güvenlik ve iş kuralları
src/data/                   üniversite, resmî link ve global içerik katalogları
prisma/                     şema, migration ve production seed
scripts/                    smoke, pilot ve operasyon betikleri
context/                    ürün kapsamı ve mimari kararlar
artifacts/                  doğrulanmış ekran görüntüleri
```

Ürün özeti [context/project-overview.md](context/project-overview.md), güncel
durum [context/current-feature.md](context/current-feature.md) ve geliştirme
kuralları [AGENTS.md](AGENTS.md) içinde tutulur.
