import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { POLICY_UPDATED_AT_LABEL, PRIVACY_VERSION } from "@/lib/policies";

export const metadata: Metadata = { title: "Gizlilik açıklaması" };

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-[#f5f7fb] px-5 py-7 sm:px-8 sm:py-10">
      <article className="mx-auto max-w-[820px] rounded-[28px] border border-[#dfe5ef] bg-white p-6 shadow-[0_20px_60px_rgba(38,55,88,.07)] sm:p-10">
        <div className="flex items-center justify-between gap-4"><BrandMark href="/" /><Link href="/" className="flex items-center gap-2 text-xs font-bold text-[#63708a] hover:text-[#2457d6]"><ArrowLeft className="size-4" />Ana sayfa</Link></div>
        <div className="mt-10 flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e8efff] text-[#2457d6]"><ShieldCheck className="size-6" /></span><div><p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Son güncelleme · {POLICY_UPDATED_AT_LABEL} · Sürüm {PRIVACY_VERSION}</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">Gizlilik açıklaması</h1></div></div>
        <div className="mt-9 space-y-7 text-sm font-medium leading-7 text-[#536078]">
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Hangi veriler işlenir?</h2><p className="mt-2">LinkedIn ile giriş sırasında ad, e-posta adresi ve profil fotoğrafı gibi OpenID Connect kapsamındaki temel hesap bilgileri alınabilir. LinkedIn, üniversite veya öğrenci durumunu Kampüsüm’e sağlamaz. Üniversite, bölüm, fakülte ve mezuniyet yılı bilgilerini kullanıcı kendisi ekler. İsteğe bağlı akademik e-posta doğrulamasında adres, doğrulama zamanı ve kısa süreli tek kullanımlık bağlantı kaydı işlenir.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Uygulama içi veriler</h2><p className="mt-2">Paylaşımlar, yanıtlar, beğeniler, kaydedilenler, topluluk üyelikleri, etkinlik katılımları, kişisel program kayıtları, bağlantı istekleri, özel mesajlar ve yüklenen kaynaklar hizmetin çalışması için saklanır. Öğrenci numarası zorunlu değildir ve ürünün mevcut sürümünde talep edilmez.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Amaç ve kampüs ayrımı</h2><p className="mt-2">Veriler; hesabı çalıştırmak, seçilen üniversiteye ait akış ve kaynakları göstermek, güvenliği sağlamak ve kötüye kullanımı sınırlamak için işlenir. İçerik sorguları giriş yapan kullanıcının seçtiği kampüs kimliğiyle sınırlandırılır.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Kampüs profili görünürlüğü</h2><p className="mt-2">Ad, profil fotoğrafı, başlık, fakülte, bölüm, hedef mezuniyet yılı, hakkında metni, beceriler ve isteğe bağlı portfolyo bağlantısı yalnızca aynı üniversiteyi seçmiş, giriş yapmış Kampüsüm kullanıcılarına gösterilebilir. E-posta adresi, akademik e-posta ve öğrenci numarası profil dizininde gösterilmez. Engellenen kullanıcılar birbirlerinin profillerine ve içeriklerine erişemez.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Bağlantılar ve özel mesajlar</h2><p className="mt-2">Bağlantı isteği yalnızca aynı üniversitedeki aktif hesaplara gönderilebilir. Bire bir mesajlaşma, isteğin karşılıklı olarak kabul edilmesinden sonra açılır ve yazışmalar yalnızca iki katılımcı tarafından görüntülenebilir. Bir bağlantının kaldırılması veya kullanıcı engellenmesi, ortak sohbeti ve mesaj geçmişini kalıcı olarak siler. Bildirilen mesajlar güvenlik incelemesi için yetkili kampüs moderatörlerine gösterilebilir.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Hizmet sağlayıcılar</h2><p className="mt-2">Uygulama Vercel üzerinde çalışır; veritabanı PostgreSQL/Neon altyapısında, yüklenen dosyalar Cloudflare R2 üzerinde tutulabilir. LinkedIn yalnızca giriş sağlayıcısıdır. Akademik e-posta doğrulama iletileri Brevo üzerinden gönderilebilir. Bu sağlayıcılar kendi güvenlik ve gizlilik koşullarına tabidir.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Dosyalar ve erişim</h2><p className="mt-2">Yeni yüklenen dosyalar uygulama içi korumalı adreslerden sunulur ve kampüs üyeliği kontrol edilir. Kullanıcı, yalnızca paylaşma hakkına sahip olduğu içerikleri yüklemelidir; hassas kişisel bilgi içeren belgeler paylaşılmamalıdır.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Saklama, indirme ve silme</h2><p className="mt-2">Profil sayfasından hesap verilerinin; bağlantı ve sohbet kayıtları dahil JSON kopyası indirilebilir. “Hesabı sil” işlemi profil, içerik, etkileşim, bağlantı, mesaj, program kayıtları ve kullanıcıya ait yükleme klasörünü kalıcı olarak kaldırır. Yasal bir zorunluluk veya güvenlik incelemesi bulunmadıkça veriler hizmet amacı dışında saklanmaz.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Bağımsızlık</h2><p className="mt-2">Kampüsüm, listelenen üniversitelerin veya LinkedIn’in resmî ürünü değildir. Üniversite kataloğu, kurum seçimini kolaylaştırmak amacıyla YÖK Atlas’ın kamuya açık listesinden hazırlanmıştır.</p></section>
        </div>
      </article>
    </main>
  );
}
