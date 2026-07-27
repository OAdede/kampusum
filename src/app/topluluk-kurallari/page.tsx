import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, UsersRound } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export const metadata: Metadata = { title: "Topluluk kuralları" };

const rules = [
  ["Saygılı ve güvenli iletişim", "Hakaret, taciz, tehdit, nefret söylemi, ayrımcılık, ısrarlı takip ve kişisel hedef göstermeye izin verilmez."],
  ["Doğru kampüs ve doğru bağlam", "Etkinlik, topluluk ve kaynaklar seçilen üniversiteyle ilgili olmalı; yanıltıcı kurum veya kişi temsili yapılmamalıdır."],
  ["Telif ve paylaşım hakkı", "Yalnızca kendi ürettiğin, açık lisanslı veya paylaşma iznine sahip olduğun dosyaları yükle. Kitap, ücretli ders içeriği, sınav güvenliğini ihlal eden belge ve korsan yazılım paylaşma."],
  ["Kişisel veri ve mahremiyet", "Telefon, adres, öğrenci numarası, kimlik belgesi, özel yazışma veya başka bir kişiye ait fotoğrafı açık rıza olmadan yayınlama."],
  ["Spam ve ticari kötüye kullanım", "Tekrarlanan reklam, sahte çekiliş, kimlik avı, zararlı bağlantı, otomatik etkileşim ve yanıltıcı iş/staj ilanı yasaktır."],
  ["Güvenli etkinlikler", "Etkinlik açıklaması düzenleyeni, zamanı, konumu ve varsa kontenjanı doğru belirtmelidir. Tehlikeli veya yasa dışı faaliyete çağrı yapılamaz."],
  ["Bağlantılar ve özel mesajlar", "Bağlantı isteği veya mesaj yoluyla ısrar, taciz, istenmeyen reklam ve kişisel bilgi talebi yasaktır. Rahatsız olduğun kullanıcıyı engelleyebilir, mesajı gizlice moderasyona bildirebilirsin."],
];

export default function CommunityRulesPage() {
  return (
    <main className="min-h-dvh bg-[#f5f7fb] px-5 py-7 sm:px-8 sm:py-10">
      <article className="mx-auto max-w-[820px] rounded-[28px] border border-[#dfe5ef] bg-white p-6 shadow-[0_20px_60px_rgba(38,55,88,.07)] sm:p-10">
        <div className="flex items-center justify-between gap-4"><BrandMark href="/" /><Link href="/" className="flex items-center gap-2 text-xs font-bold text-[#63708a] hover:text-[#2457d6]"><ArrowLeft className="size-4" />Ana sayfa</Link></div>
        <div className="mt-10 flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e5f6ee] text-[#2d8a62]"><UsersRound className="size-6" /></span><div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2d8a62]">Kampüsün ortak zemini</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">Topluluk kuralları</h1><p className="mt-3 text-sm font-medium leading-6 text-[#63708a]">Kampüsüm öğrencilerin soru sorabildiği, kaynak paylaşabildiği ve birlikte üretebildiği güvenli bir alan olmayı amaçlar.</p></div></div>
        <div className="mt-9 grid gap-4">
          {rules.map(([title, description], index) => <section key={title} className="rounded-2xl border border-[#e3e8f0] bg-[#f8f9fc] p-5"><div className="flex gap-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#13213c] font-mono text-[10px] font-bold text-white">{String(index + 1).padStart(2, "0")}</span><div><h2 className="font-heading text-base font-bold text-[#13213c]">{title}</h2><p className="mt-1.5 text-xs font-medium leading-6 text-[#63708a]">{description}</p></div></div></section>)}
        </div>
        <section className="mt-7 rounded-2xl border border-[#ead891] bg-[#fff8df] p-5"><h2 className="font-heading text-base font-bold text-[#4e3b0c]">İçerik sorumluluğu ve yaptırım</h2><p className="mt-2 text-xs font-medium leading-6 text-[#80641e]">Kullanıcı, paylaştığı içeriğin hukuka ve bu kurallara uygunluğundan sorumludur. Güvenliği veya başkalarının haklarını ihlal eden içerikler kaldırılabilir; tekrarlanan veya ağır ihlallerde hesap erişimi sınırlandırılabilir. Acil tehlike durumunda uygulama içi işlem beklenmeden ilgili kurumlara başvurulmalıdır.</p></section>
        <p className="mt-7 text-center text-[11px] font-semibold text-[#7b879c]">Gizlilik ayrıntıları için <Link href="/gizlilik" className="font-extrabold text-[#2457d6] hover:underline">gizlilik açıklamasını</Link> inceleyebilirsin.</p>
      </article>
    </main>
  );
}
