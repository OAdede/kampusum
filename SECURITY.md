# Güvenlik Politikası

## Desteklenen sürüm

Kampüsüm henüz erken aşamadadır. Yalnızca `main` dalındaki en güncel production sürümü güvenlik güncellemeleri alır.

## Açık bildirme

Bir güvenlik açığı bulursanız ayrıntıları herkese açık issue veya paylaşım olarak yayımlamayın. Depo yöneticisiyseniz GitHub deposundaki **Security → Advisories → New draft security advisory** alanından özel bir taslak açın. Diğer depo katılımcıları, yöneticiyi mevcut özel iletişim kanalından bilgilendirmelidir.

Bildirimde mümkünse etkilenen rota veya ekranı, tekrar üretme adımlarını, beklenen etkiyi ve kişisel veri içermeyen bir kanıtı paylaşın. Gerçek kullanıcı verisini indirmeyin, değiştirmeyin veya silmeyin.

## Gizli değerler

Neon, Cloudflare R2, LinkedIn OAuth, e-posta ve cron anahtarları yalnızca Vercel ortam değişkenlerinde tutulur. `.env` dosyaları ve anahtar değerleri repoya eklenmez. Şüpheli bir ifşa halinde ilgili anahtar sağlayıcı panelinden iptal edilip yenisi oluşturulur.
