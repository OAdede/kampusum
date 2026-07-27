import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileCheck2 } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { POLICY_UPDATED_AT_LABEL, TERMS_VERSION } from "@/lib/policies";

export const metadata: Metadata = { title: "Kullanım koşulları" };

export default function TermsPage() {
  return (
    <main className="min-h-dvh bg-[#f5f7fb] px-5 py-7 sm:px-8 sm:py-10">
      <article className="mx-auto max-w-[820px] rounded-[28px] border border-[#dfe5ef] bg-white p-6 shadow-[0_20px_60px_rgba(38,55,88,.07)] sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <BrandMark href="/" />
          <Link href="/" className="flex items-center gap-2 text-xs font-bold text-[#63708a] hover:text-[#2457d6]"><ArrowLeft className="size-4" />Ana sayfa</Link>
        </div>
        <div className="mt-10 flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#fff1c9] text-[#79590b]"><FileCheck2 className="size-6" /></span>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#79590b]">Son güncelleme · {POLICY_UPDATED_AT_LABEL} · Sürüm {TERMS_VERSION}</p>
            <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">Kullanım koşulları</h1>
          </div>
        </div>
        <div className="mt-9 space-y-7 text-sm font-medium leading-7 text-[#536078]">
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Hizmetin kapsamı</h2><p className="mt-2">Kampüsüm; kullanıcıların seçtikleri üniversite kapsamında paylaşım, kaynak, etkinlik ve topluluk oluşturmasına yardımcı olan bağımsız bir öğrenci ağıdır. Üniversitelerin, LinkedIn’in veya kamu kurumlarının resmî hizmeti değildir.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Hesap ve beyanlar</h2><p className="mt-2">LinkedIn yalnızca temel kimlik ve oturum bilgisi sağlar. Üniversite, bölüm, mezuniyet yılı ve kampüs rolü kullanıcı beyanıdır; ayrıca doğrulanmadıkça resmî öğrenci ya da personel statüsü anlamına gelmez. .edu.tr e-posta doğrulaması yalnızca ilgili posta kutusuna erişimi gösterir; seçilen kurum veya rolün resmî onayı değildir. Hesabındaki bilgileri doğru ve güncel tutmak senin sorumluluğundadır.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">İçerik ve fikrî haklar</h2><p className="mt-2">Paylaştığın içerik üzerindeki hakların sende kalır. İçeriği hizmet içinde göstermek, saklamak ve diğer kampüs üyelerine sunmak için Kampüsüm’e hizmetle sınırlı, devredilemez ve hesabın ya da içeriğin silinmesiyle sona eren kullanım izni verirsin. Başkasına ait telifli veya gizli içeriği izinsiz yükleyemezsin.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Güvenlik ve yaptırım</h2><p className="mt-2">Topluluk kurallarını veya hukuku ihlal eden içerikler gizlenebilir ya da kaldırılabilir. Ağır veya tekrarlanan ihlallerde hesap geçici ya da kalıcı olarak sınırlandırılabilir. Raporlar incelenirken işlem gerekçesi ve moderasyon kaydı tutulabilir.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Hizmet sürekliliği</h2><p className="mt-2">Hizmet geliştirme aşamasındadır; özellikler değişebilir, geçici kesintiler yaşanabilir. Kritik verilerin tek kopyasını Kampüsüm’de tutmamalısın. Güvenlik, bakım veya yasal zorunluluk nedeniyle belirli işlevler sınırlandırılabilir.</p></section>
          <section><h2 className="font-heading text-lg font-bold text-[#13213c]">Hesabı sonlandırma</h2><p className="mt-2">Profil sayfasından verilerinin bir kopyasını indirebilir ve hesabını silebilirsin. Hesap silme; ilişkili içerik ve dosyaların kaldırılmasını başlatır. Yasal zorunluluk veya güvenlik kaydı gerektiren sınırlı veriler, zorunlu süre boyunca saklanabilir.</p></section>
        </div>
        <p className="mt-8 text-center text-xs font-semibold text-[#7b879c]">Ayrıca <Link href="/topluluk-kurallari" className="font-extrabold text-[#2457d6] hover:underline">topluluk kurallarını</Link> ve <Link href="/gizlilik" className="font-extrabold text-[#2457d6] hover:underline">gizlilik açıklamasını</Link> incele.</p>
      </article>
    </main>
  );
}

