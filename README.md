# Kampüsüm

Kampüsüm; öğrencilerin ders programını, kampüs duyurularını, etkinlikleri,
toplulukları ve ortak ders kaynaklarını tek bir uygulamada buluşturan responsive
bir kampüs uygulamasıdır.

![Kampüsüm masaüstü görünümü](artifacts/dashboard-desktop-fixed.png)

## Neler var?

- LinkedIn OpenID Connect ile Auth.js oturumu
- Neon PostgreSQL ve Prisma 7 veri modeli
- Cloudflare R2 dosya yükleme altyapısı
- Günlük ders rotası ve haftalık program
- Kampüs akışı, beğenme ve kaydetme etkileşimleri
- Etkinlik filtreleme ve programa ekleme
- Öğrenci topluluklarına katılma
- Ders kaynağı arama, filtreleme, kaydetme ve paylaşma
- Telefon, tablet ve masaüstüne uyumlu arayüz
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

### 2. Neon ve Prisma

Neon'da bir PostgreSQL projesi oluşturun. Pooled connection string değerini
`DATABASE_URL` alanına yazın ve şemayı uygulayın:

```powershell
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
```

`db:seed`, boş veritabanına örnek etkinlikleri, toplulukları, duyuruyu ve kariyer
kaynağını ekler. Gerçek kurum verileri hazırsa bu adım atlanabilir.

Geliştirme sırasında yeni migration oluşturmak için `npm run db:migrate`
kullanılabilir.

### 3. Cloudflare R2

Bir R2 bucket ve S3 API token oluşturup aşağıdaki alanları doldurun:

- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_URL` (public/custom domain)

Dosya API'si boyut, dosya adı, uzantı, MIME türü ve gerçek dosya imzasını
doğrular; izin verilen dosyalar en fazla 10 MB olabilir. Production ortamında
yükleme ve bütün veri değişiklikleri oturum gerektirir.

Uygulama ayrıca güvenlik başlıkları, istek hız sınırı, sıkı Zod şemaları,
kullanıcıya en yakın yetkilendirme kontrolleri ve güvenli hata ekranları içerir.

## Komutlar

```powershell
npm run dev                 # geliştirme sunucusu
npm run dev:fresh           # önbelleği temizleyip geliştirme sunucusunu aç
npm run clean               # Next.js derleme önbelleğini temizle
npm run build               # production derlemesi
npm run lint                # kod kalitesi
npm run typecheck           # TypeScript kontrolü
npm run test                # birim testleri
npm run db:generate         # Prisma client üretimi
npm run db:migrate          # geliştirme migration'ı
npm run db:migrate:deploy   # mevcut migration'ları uygula
npm run db:seed             # örnek başlangıç verilerini ekle
npm run db:studio           # Prisma Studio
```

Proje klasörünün adı veya konumu değiştirilirse Turbopack eski mutlak yolu
önbellekte tutabilir. Bu durumda bir kez `npm run dev:fresh` çalıştırmak yeterlidir.

## Proje yapısı

```text
src/app/                    sayfalar ve API route'ları
src/components/             arayüz bileşenleri
src/hooks/                  kalıcı istemci etkileşimleri
src/lib/                    Prisma, R2, doğrulama ve örnek veriler
prisma/                     veri şeması ve migration
context/                    ürün kapsamı ve çalışma kararları
artifacts/                  doğrulanmış ekran görüntüleri
```

Ürün kapsamı `context/features/mvp-spec.md`, mimari özeti
`context/project-overview.md` dosyasında tutulur.
