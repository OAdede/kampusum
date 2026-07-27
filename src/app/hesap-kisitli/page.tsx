import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { RestrictedAccountActions } from "@/components/auth/restricted-account-actions";
import { getCurrentViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Hesap erişimi sınırlandı" };
export const dynamic = "force-dynamic";

export default async function RestrictedAccountPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) redirect("/giris");
  if (viewer.accountStatus === "ACTIVE") redirect(viewer.onboardingCompleted ? "/dashboard" : "/baslangic");
  const deleting = viewer.accountStatus === "DELETION_PENDING" || viewer.accountStatus === "DELETED";

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f5f7fb] px-5 py-10">
      <section className="w-full max-w-[560px] rounded-[28px] border border-[#e2d4d1] bg-white p-7 shadow-[0_24px_70px_rgba(38,55,88,.09)] sm:p-10">
        <BrandMark href="/" />
        <span className="mt-10 grid size-14 place-items-center rounded-2xl bg-[#ffe9e5] text-[#a34d45]"><ShieldAlert className="size-7" /></span>
        <p className="mt-6 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#a34d45]">{deleting ? "Hesap silme" : "Hesap güvenliği"}</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">{deleting ? "Hesabın silinmek üzere kapatıldı." : "Hesap erişimin sınırlandı."}</h1>
        <p className="mt-4 text-sm font-medium leading-7 text-[#63708a]">{deleting ? "İçeriklerin, dosyaların ve kişisel bilgilerinin güvenli silme işlemi arka planda yürütülüyor. Bu hesapla kampüs alanlarına yeniden giriş yapılamaz." : "Kampüsüm hesabın, topluluk güvenliği incelemesi sonucunda geçici olarak kullanıma kapatıldı. Bu sırada içerik oluşturamaz veya kampüs alanlarına erişemezsin."}</p>
        {viewer.suspensionReason && (
          <div className="mt-5 rounded-2xl border border-[#efd6d2] bg-[#fff7f5] p-4">
            <p className="text-xs font-extrabold text-[#8f3932]">İşlem gerekçesi</p>
            <p className="mt-1 text-sm font-medium leading-6 text-[#705b59]">{viewer.suspensionReason}</p>
          </div>
        )}
        {!deleting && <p className="mt-5 text-xs font-semibold leading-6 text-[#7b879c]">Bu işlemin hatalı olduğunu düşünüyorsan proje yöneticisiyle iletişime geç. İtiraz kanalı tanımlanana kadar yeni hesap açarak kısıtlamayı aşmaya çalışma.</p>}
        <RestrictedAccountActions />
      </section>
    </main>
  );
}
