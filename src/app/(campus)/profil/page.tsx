import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Award, BookOpenText, CheckCircle2, GraduationCap, Link2, MapPin, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ProfileActions } from "@/components/profile/profile-actions";
import { BlockedUsers } from "@/components/profile/blocked-users";
import { AcademicEmailVerification } from "@/components/profile/academic-email-verification";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { getCampusExperienceViewer } from "@/lib/viewer";
import { isAcademicEmailDeliveryConfigured } from "@/lib/academic-email-service";
import { getBlockedUsers, getProfileStats } from "@/lib/campus-data";

export const metadata: Metadata = { title: "Profilim" };

export default async function ProfilePage() {
  const [viewer, stats, blockedUsers] = await Promise.all([getCampusExperienceViewer(), getProfileStats(), getBlockedUsers()]);
  // The (campus) layout redirects unauthenticated visitors, but layout and page
  // render in parallel — returning null here would paint a blank frame first.
  if (!viewer) redirect("/giris");
  const profileChecks = [
    Boolean(viewer.university),
    Boolean(viewer.department),
    Boolean(viewer.headline),
    Boolean(viewer.bio),
    Boolean(viewer.skills.length),
    Boolean(viewer.portfolioUrl),
    viewer.campusMembershipStatus !== "SELF_DECLARED",
  ];
  const profileStrength = Math.round((profileChecks.filter(Boolean).length / profileChecks.length) * 100);
  const membershipDescription = viewer.campusMembershipStatus === "SELF_DECLARED"
    ? `${viewer.campusRole === "STAFF" ? "Personel durumu ve kampüs seçimi" : "Kampüs seçimi"} kullanıcı beyanına dayanır. LinkedIn öğrenci veya personel statüsünü doğrulamaz.`
    : viewer.campusMembershipStatus === "ACADEMIC_EMAIL_VERIFIED"
      ? ".edu.tr akademik e-posta erişimin doğrulandı; üniversite ve rol seçimin kullanıcı beyanıdır."
      : "Kampüs üyeliğin kurum tarafından doğrulandı.";

  return (
    <>
      <PageHeader eyebrow="Öğrenci profili" title="Kampüsteki kimliğin" description="İlgi alanlarını, bölümünü ve ürettiklerini görünür kıl; doğru insanlarla daha kolay buluş." action={<ProfileActions viewer={viewer} />} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-[28px] bg-[#13213c] p-6 text-white sm:p-8">
            <div className="absolute -right-8 -top-20 h-64 w-28 rotate-[18deg] rounded-full border-[30px] border-[#2457d6]/25" />
            <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center">
              <Avatar className="size-24 border-4 border-white/15 shadow-xl">
                {viewer.image && <AvatarImage src={viewer.image} alt="" />}
                <AvatarFallback className="bg-[#2457d6] font-heading text-2xl font-bold text-white">{viewer.initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-heading text-3xl font-bold tracking-[-0.045em]">{viewer.name}</h2>{viewer.campusMembershipStatus !== "SELF_DECLARED" && <CheckCircle2 className="size-5 fill-[#83a6ff] text-[#13213c]" />}</div>
                <p className="mt-2 text-sm font-semibold text-white/65">{viewer.headline || "Kısa tanıtım henüz eklenmedi."}</p>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-white/45"><span className="flex items-center gap-1.5"><GraduationCap className="size-4 text-[#f5b942]" />{viewer.department}</span>{viewer.university?.location && <span className="flex items-center gap-1.5"><MapPin className="size-4 text-[#f5b942]" />{viewer.university.location}</span>}<span className="font-mono">{viewer.year}</span></div>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white/70"><Link2 className="size-4 text-[#83a6ff]" />{viewer.linkedInConnected ? "LinkedIn kimliği bağlı" : "Tanıtım profili"}</span>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: BookOpenText, value: stats.resourceCount.toLocaleString("tr-TR"), label: "Paylaşılan kaynak", color: "text-[#2457d6] bg-[#e8efff]" },
              { icon: UsersRound, value: stats.communityCount.toLocaleString("tr-TR"), label: "Katıldığı topluluk", color: "text-[#2d8a62] bg-[#e5f6ee]" },
              { icon: Award, value: stats.downloadCount.toLocaleString("tr-TR"), label: "Kaynak indirmesi", color: "text-[#79590b] bg-[#fff1c9]" },
            ].map((item) => (
              <div key={item.label} className="rounded-[20px] border border-[#dfe5ef] bg-white p-4"><span className={`grid size-9 place-items-center rounded-xl ${item.color}`}><item.icon className="size-4" /></span><p className="mt-4 font-heading text-2xl font-bold tracking-[-0.04em] text-[#13213c]">{item.value}</p><p className="mt-1 text-[10px] font-bold text-[#7b879c]">{item.label}</p></div>
            ))}
          </section>

          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-6">
            <div className="flex items-center justify-between"><div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Hakkımda</p><h2 className="mt-1 font-heading text-lg font-bold text-[#13213c]">{viewer.bio ? "Kampüse kendini anlat" : "Profilini tamamla"}</h2></div><Sparkles className="size-5 text-[#f5b942]" /></div>
            <p className="mt-4 text-sm font-medium leading-7 text-[#5e6b83]">{viewer.bio || "İlgi alanlarını, üzerinde çalıştığın konuları ve kampüste kimlerle tanışmak istediğini ekleyebilirsin."}</p>
            <div className="mt-5 flex flex-wrap gap-2">{viewer.skills.map((skill) => <span key={skill} className="rounded-lg border border-[#dfe5ef] bg-[#f7f9fc] px-3 py-1.5 text-[10px] font-extrabold text-[#46536b]">{skill}</span>)}{viewer.skills.length === 0 && <span className="text-[11px] font-semibold text-[#8a95a7]">Henüz beceri eklenmedi.</span>}</div>
            {viewer.portfolioUrl && <a href={viewer.portfolioUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex text-xs font-extrabold text-[#2457d6] hover:underline">Portfolyoyu aç</a>}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="font-heading text-base font-bold text-[#13213c]">Profil gücü</h2><span className="font-mono text-xs font-bold text-[#2457d6]">%{profileStrength}</span></div>
            <Progress value={profileStrength} className="mt-3 h-2" />
            <div className="mt-5 space-y-3">
              {[{ done: viewer.linkedInConnected, text: viewer.linkedInConnected ? "LinkedIn ile giriş yaptın" : "Tanıtım modundasın" }, { done: Boolean(viewer.department), text: "Bölüm bilgini ekledin" }, { done: Boolean(viewer.bio), text: viewer.bio ? "Kendini tanıttın" : "Hakkımda alanını doldur" }, { done: Boolean(viewer.portfolioUrl), text: viewer.portfolioUrl ? "Portfolyo bağlantısı ekledin" : "Portfolyo bağlantısı ekle" }].map((item) => <div key={item.text} className="flex items-center gap-2.5 text-[11px] font-bold text-[#5f6c83]"><span className={`grid size-5 place-items-center rounded-full ${item.done ? "bg-[#e5f6ee] text-[#2d8a62]" : "bg-[#f1f4f8] text-[#9aa5b7]"}`}>{item.done ? <CheckCircle2 className="size-3.5" /> : <span className="size-1 rounded-full bg-current" />}</span>{item.text}</div>)}
            </div>
          </section>

          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Kampüs üyeliği</p>
            <div className="mt-4 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]"><ShieldCheck className="size-5" /></span><div><p className="text-xs font-extrabold text-[#273550]">{viewer.university?.name}</p><p className="mt-1 text-xs font-semibold leading-5 text-[#7b879c]">{membershipDescription}</p></div></div>
          </section>

          <AcademicEmailVerification viewer={viewer} deliveryConfigured={isAcademicEmailDeliveryConfigured()} />

          <BlockedUsers initialUsers={blockedUsers} />
        </aside>
      </div>
    </>
  );
}
