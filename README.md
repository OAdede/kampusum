# Kampüsüm

Kampüsüm; farklı üniversitelerdeki öğrencilerin kendi kampüslerine ayrılmış ders
programını, akışı, etkinlikleri, toplulukları ve ortak ders kaynaklarını tek bir
uygulamada buluşturan bağımsız bir öğrenci ağıdır.

![Kampüsüm masaüstü görünümü](artifacts/dashboard-desktop-fixed.png)

## Neler var?

- LinkedIn OpenID Connect ile Auth.js oturumu
- İsteğe bağlı `.edu.tr` akademik e-posta doğrulaması
- YÖK Atlas kaynaklı 227 kurumluk kampüs seçimi ve ilk giriş kurulumu
- Yerel kampüs içeriğini global rehber ve fırsatlarla güvenli biçimde birleştiren LOCAL/GLOBAL veri kapsamı
- Aynı kampüsteki öğrencileri bölüm ve ortak ilgi alanlarına göre bulma, güvenli profil görüntüleme ve davet bağlantısı
- Aynı kampüs içinde karşılıklı onaylı bağlantı istekleri, bağlantı yönetimi ve engelleme halinde güvenli ilişki temizliği
- Kabul edilmiş bağlantılar arasında özel mesajlaşma, okundu bilgisi, mesaj silme ve moderasyona bildirme
- Neon PostgreSQL ve Prisma 7 veri modeli
- Oturum ve kampüs kontrolünden geçen Cloudflare R2 dosya altyapısı
- Kullanıcının oluşturup silebildiği kişisel ders ve teslim programı
- Kampüs akışı; paylaşım ve yanıt oluşturma, düzenleme, silme, beğenme ve kaydetme
- Etkinlik oluşturma, düzenleme, iptal etme, filtreleme ve programa ekleme
- Öğrenci topluluğu kurma, yönetme ve topluluklara katılma
- Ders kaynağı arama, filtreleme, kaydetme, paylaşma, düzenleme ve silme
- Beğeni, yanıt, etkinlik, bağlantı ve mesaj hareketleri için canlı bildirim merkezi
- Kullanıcı engelleme, değişmez şikâyet kanıtı, moderasyon kuyruğu ve denetlenebilir yönetim geçmişi
- Resmî RSS/ICS etkinlik kaynakları, fingerprint tabanlı tekrar engelleme ve moderatör onay kuyruğu
- Moderasyon ekranında resmî etkinlik adaylarını onaylama/reddetme, kaynak ekleme ve kaynak sağlık takibi
- 20 öne çıkan üniversite için doğrulanmış resmî site, öğrenci işleri, akademik takvim, kütüphane ve etkinlik bağlantıları
- Askıya alınmış hesap akışı ile kullanım koşulları, gizlilik ve topluluk kuralları sayfaları
- Gerçek profil istatistikleri, veri dışa aktarma ve tekrar çalıştırılabilir arka plan işleriyle güvenli hesap silme
- Telefon, tablet ve masaüstüne uyumlu arayüz
- Vercel Web Analytics, Speed Insights, sosyal paylaşım görseli, sitemap, robots ve kurulabilir uygulama manifesti
- Servis anahtarları olmadan çalışan güvenli yerel demo modu

## Teknoloji

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, shadcn/ui,
Auth.js v5, Prisma 7, Neon PostgreSQL, Cloudflare R2, Zod ve Vitest.

## Hızlı başlangıç

Node.js 20.9 veya daha güncel bir sürüm kullanın.

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Ardından `http://localhost:3000` adresini açın. `.env.example` içindeki
`ALLOW_DEMO_MODE="true"` sayesinde harici hesap kurmadan tüm ekranlar ve temel
etkileşimler denenebilir. Demo modu production ortamında otomatik olarak devre
dışı kalır.

## Gerçek servisleri bağlama

### 1. LinkedIn girişi

LinkedIn Developer Portal'da bir uygulama oluşturun ve **Sign In with LinkedIn
using OpenID Connect** ürününü etkinleştirin. Yetkili yönlendirme adresleri:

- Yerel: `http://localhost:3000/api/auth/callback/linkedin`
- Canlı: `https://alan-adiniz.com/api/auth/callback/linkedin`

Client ID ve Client Secret değerlerini `.env` dosyasındaki
`AUTH_LINKEDIN_ID` ve `AUTH_LINKEDIN_SECRET` alanlarına ekleyin. Güçlü bir
`AUTH_SECRET` üretmek için:

```powershell
npx auth secret
```

LinkedIn OIDC yalnızca ad, e-posta ve profil fotoğrafı gibi temel bilgileri
sağlar; üniversite veya öğrenci durumunu doğrulamaz. Kullanıcı ilk girişte YÖK
Atlas kataloğundan kampüsünü ve bölümünü kendisi seçer.

### 2. Neon ve Prisma

Neon'da bir PostgreSQL projesi oluşturun. Pooled connection string değerini
`DATABASE_URL` alanına yazın ve şemayı uygulayın:

```powershell
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
```

`db:seed`, yalnızca YÖK Atlas üniversite kataloğunu ekler. Üretim ortamına örnek
etkinlik, topluluk, profil veya paylaşım eklenmez.

Geliştirme sırasında yeni migration oluşturmak için `npm run db:migrate`
kullanılabilir.

### 3. Cloudflare R2

Bir R2 bucket ve S3 API token oluşturup aşağıdaki alanları doldurun:

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`

Dosya API'si boyut, dosya adı, uzantı, MIME türü ve gerçek dosya imzasını
doğrular; izin verilen dosyalar en fazla 10 MB olabilir. Production ortamında
yükleme ve bütün veri değişiklikleri oturum gerektirir. Bucket için R2 public
development URL kapalı tutulmalıdır; yeni dosyalar yalnızca uygulamanın
`/api/files/...` rotasından oturum ve kampüs yetkisi kontrol edilerek sunulur.

Uygulama ayrıca güvenlik başlıkları, istek hız sınırı, sıkı Zod şemaları,
kullanıcıya en yakın yetkilendirme kontrolleri ve güvenli hata ekranları içerir.

### 4. Ücretsiz Brevo e-posta doğrulaması

Akademik e-posta doğrulamasını açmak için Brevo ücretsiz hesabından alınan API
anahtarını `BREVO_API_KEY` alanına, Brevo'da doğrulanmış gönderici adresini
`EMAIL_FROM` alanına ekleyin. Görünen gönderici adı isteğe bağlı olarak
`EMAIL_FROM_NAME` ile değiştirilebilir. Bu kurulum özel alan adı satın almayı
gerektirmez; ücretsiz planın günlük gönderim sınırı geçerlidir. Sağlayıcı gerçek
bir gönderimle doğrulandıktan sonra `ACADEMIC_EMAIL_ENABLED=true` yapılarak özellik
kod değişikliği olmadan açılır; onay sürecinde `false` bırakılmalıdır.
Doğrulama bağlantıları 30 dakika geçerlidir, tek kullanımlıktır ve veritabanında
yalnızca SHA-256 özeti saklanır.

### 5. Vercel Cron

Etkinlik kaynakları ve güvenli hesap silme işleri `vercel.json` içindeki günlük
cron rotalarıyla çalışır. Production ortamına en az 16 karakterlik rastgele bir
`CRON_SECRET` ekleyin. Vercel bu değeri `Authorization: Bearer ...` başlığında
gönderir; rotalar doğru başlık olmadan işlem yapmaz.

- `/api/cron/fetch-events`: aktif RSS/ICS kaynaklarını kuyruğa alır ve işler.
- `/api/cron/process-jobs`: bekleyen hesap silme state machine işlerini yürütür.
- `/api/moderation/event-sources`: yöneticinin güvenilir kaynak tanımlamasını sağlar.
- `/api/moderation/event-candidates`: moderatörün adayları onaylamasını veya reddetmesini sağlar.

## Komutlar

```powershell
npm run dev                 # geliştirme sunucusu
npm run dev:fresh           # önbelleği temizleyip geliştirme sunucusunu aç
npm run clean               # Next.js derleme önbelleğini temizle
npm run build               # production derlemesi
npm run lint                # kod kalitesi
npm run typecheck           # TypeScript kontrolü
npm run test                # birim testleri
npm run pilot:production    # 20 sanal kullanıcıyla güvenli canlı pilot
npm run pilot:authenticated # geçici Neon şemasında 20 girişli kullanıcıyla tam yazma/okuma pilotu
npm run db:generate         # Prisma client üretimi
npm run db:migrate          # geliştirme migration'ı
npm run db:migrate:deploy   # mevcut migration'ları uygula
npm run db:seed             # YÖK Atlas kurum kataloğunu ekle
npm run db:studio           # Prisma Studio
```

Proje klasörünün adı veya konumu değiştirilirse Turbopack eski mutlak yolu
önbellekte tutabilir. Bu durumda bir kez `npm run dev:fresh` çalıştırmak yeterlidir.

## Proje yapısı

```text
src/app/                    sayfalar ve API route'ları
src/components/             arayüz bileşenleri
src/hooks/                  kalıcı istemci etkileşimleri
src/lib/                    Prisma, R2, doğrulama ve kampüs güvenliği
src/data/                   YÖK Atlas kurum kataloğu
prisma/                     veri şeması ve migration
context/                    ürün kapsamı ve çalışma kararları
artifacts/                  doğrulanmış ekran görüntüleri
```

Ürün kapsamı `context/features/mvp-spec.md`, mimari özeti
`context/project-overview.md` dosyasında tutulur.
