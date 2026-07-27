import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Award, BadgeCheck, BookOpenText, CalendarDays, GraduationCap, Link2, MapPin, Sparkles, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ConnectionActions } from "@/components/connections/connection-actions";
import { UserSafetyActions } from "@/components/people/user-safety-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCampusPersonProfile } from "@/lib/campus-people";
import { getCampusExperienceViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Kampüs profili" };

const roleLabels = {
  STUDENT: "Öğrenci",
  GRADUATE: "Mezun",
  STAFF: "Akademik / idari personel",
} as const;

export default async function PersonProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const viewer = await getCampusExperienceViewer();
  // The (campus) layout redirects unauthenticated visitors, but layout and page
  // render in parallel — returning null here would paint a blank frame first.
  if (!viewer) redirect("/giris");
  if (viewer.id === userId) redirect("/profil");

  const person = await getCampusPersonProfile(userId);
  if (!person) notFound();
  const safePortfolioUrl = /^https?:\/\//i.test(person.portfolioUrl) ? person.portfolioUrl : "";
  const membershipText = person.campusMembershipStatus === "ACADEMIC_EMAIL_VERIFIED"
    ? "Akademik e-posta erişimi doğrulandı. Üniversite ve rol seçimi kullanıcı beyanıdır."
    : person.campusMembershipStatus === "INSTITUTION_VERIFIED"
      ? "Kampüs üyeliği kurum tarafından doğrulandı."
      : "Üniversite ve rol bilgileri kullanıcı beyanına dayanır.";

  return (
    <>
      <PageHeader
        eyebrow="Kampüs profili"
        title={person.name}
        description="Bu profil yalnızca aynı üniversitedeki giriş yapmış Kampüsüm kullanıcılarına görünür."
        action={<div className="flex flex-wrap items-center gap-2"><ConnectionActions userId={person.id} userName={person.name} initialConnection={person.connection} /><UserSafetyActions userId={person.id} userName={person.name} /></div>}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="relative overflow-hidden rounded-[28px] bg-[#13213c] p-6 text-white sm:p-8">
            <div className="absolute -right-8 -top-20 h-64 w-28 rotate-[18deg] rounded-full border-[30px] border-[#2457d6]/25" />
            <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center">
              <Avatar className="size-24 border-4 border-white/15 shadow-xl">
                {person.image && <AvatarImage src={person.image} alt="" />}
                <AvatarFallback className="bg-[#2457d6] font-heading text-2xl font-bold text-white">{person.initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-3xl font-bold tracking-[-0.045em]">{person.name}</h2>
                  {person.campusMembershipStatus !== "SELF_DECLARED" && <BadgeCheck className="size-5 text-[#83a6ff]" aria-label="Kampüs erişimi doğrulandı" />}
                </div>
                <p className="mt-2 text-sm font-semibold text-white/65">{person.headline}</p>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-white/45">
                  <span className="flex items-center gap-1.5"><GraduationCap className="size-4 text-[#f5b942]" />{person.department}</span>
                  {person.university.location && <span className="flex items-center gap-1.5"><MapPin className="size-4 text-[#f5b942]" />{person.university.location}</span>}
                  <span className="font-mono">{roleLabels[person.campusRole]}{person.graduationYear ? ` · ${person.graduationYear}` : ""}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BookOpenText, value: person.stats.postCount, label: "Aktif gönderi", color: "text-[#2457d6] bg-[#e8efff]" },
              { icon: Award, value: person.stats.resourceCount, label: "Paylaşılan kaynak", color: "text-[#79590b] bg-[#fff1c9]" },
              { icon: UsersRound, value: person.stats.communityCount, label: "Topluluk üyeliği", color: "text-[#2d8a62] bg-[#e5f6ee]" },
              { icon: CalendarDays, value: person.stats.eventCount, label: "Etkinlik katılımı", color: "text-[#c34c40] bg-[#ffe9e5]" },
            ].map((item) => (
              <div key={item.label} className="rounded-[20px] border border-[#dfe5ef] bg-white p-4">
                <span className={`grid size-9 place-items-center rounded-xl ${item.color}`}><item.icon className="size-4" /></span>
                <p className="mt-4 font-heading text-2xl font-bold tracking-[-0.04em] text-[#13213c]">{item.value.toLocaleString("tr-TR")}</p>
                <p className="mt-1 text-[10px] font-bold text-[#7b879c]">{item.label}</p>
              </div>
            ))}
          </section>

          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-6">
            <div className="flex items-center justify-between"><div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Hakkında</p><h2 className="mt-1 font-heading text-lg font-bold text-[#13213c]">Kampüse kendini anlatıyor</h2></div><Sparkles className="size-5 text-[#f5b942]" /></div>
            <p className="mt-4 text-sm font-medium leading-7 text-[#5e6b83]">{person.bio || "Bu kullanıcı henüz kendisi hakkında bir açıklama eklemedi."}</p>
            <div className="mt-5 flex flex-wrap gap-2">{person.skills.map((skill) => <span key={skill} className={`rounded-lg border px-3 py-1.5 text-[10px] font-extrabold ${person.commonSkills.includes(skill) ? "border-[#b9d2ff] bg-[#e8efff] text-[#2457d6]" : "border-[#dfe5ef] bg-[#f7f9fc] text-[#46536b]"}`}>{skill}{person.commonSkills.includes(skill) ? " · ortak" : ""}</span>)}{person.skills.length === 0 && <span className="text-[11px] font-semibold text-[#8a95a7]">Henüz beceri eklenmedi.</span>}</div>
            {safePortfolioUrl && <a href={safePortfolioUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2457d6] hover:underline"><Link2 className="size-4" />Portfolyoyu aç</a>}
          </section>
        </div>

        <aside className="space-y-5">
          {(person.sameDepartment || person.commonSkills.length > 0) && (
            <section className="rounded-[24px] border border-[#b9d2ff] bg-[#e8efff] p-5">
              <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]"><Sparkles className="size-4" />Ortak zemin</p>
              <h2 className="mt-3 font-heading text-lg font-bold text-[#13213c]">Tanışmak için bir nedeniniz var</h2>
              <p className="mt-2 text-xs font-semibold leading-5 text-[#536078]">{person.sameDepartment && "Aynı bölümdesiniz."} {person.commonSkills.length > 0 && `Ortak ilgi alanlarınız: ${person.commonSkills.join(", ")}.`}</p>
            </section>
          )}
          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Kampüs üyeliği</p>
            <div className="mt-4 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]"><GraduationCap className="size-5" /></span><div><p className="text-xs font-extrabold text-[#273550]">{person.university.name}</p><p className="mt-1 text-xs font-semibold leading-5 text-[#7b879c]">{membershipText}</p></div></div>
          </section>
        </aside>
      </div>
    </>
  );
}
