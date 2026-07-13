import type { Metadata } from "next";
import { Award, BookOpenText, BriefcaseBusiness, CheckCircle2, GraduationCap, MapPin, Sparkles, UsersRound } from "lucide-react";
import { isLinkedInConfigured } from "@/auth";
import { PageHeader } from "@/components/page-header";
import { ProfileActions } from "@/components/profile/profile-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { getCurrentViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Profilim" };

export default async function ProfilePage() {
  const viewer = await getCurrentViewer();
  if (!viewer) return null;
  const linkedInReady = isLinkedInConfigured();

  return (
    <>
      <PageHeader eyebrow="Öğrenci profili" title="Kampüsteki kimliğin" description="İlgi alanlarını, bölümünü ve ürettiklerini görünür kıl; doğru insanlarla daha kolay buluş." action={<ProfileActions linkedInReady={linkedInReady} viewer={viewer} />} />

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
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-heading text-3xl font-bold tracking-[-0.045em]">{viewer.name}</h2><CheckCircle2 className="size-5 fill-[#83a6ff] text-[#13213c]" /></div>
                <p className="mt-2 text-sm font-semibold text-white/65">{viewer.headline}</p>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-semibold text-white/45"><span className="flex items-center gap-1.5"><GraduationCap className="size-4 text-[#f5b942]" />{viewer.department}</span><span className="flex items-center gap-1.5"><MapPin className="size-4 text-[#f5b942]" />Isparta</span><span className="font-mono">{viewer.year}</span></div>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white/70"><span className="grid size-4 place-items-center rounded-sm bg-[#0a66c2] text-[9px] font-black text-white">{linkedInReady ? "in" : "K"}</span>{linkedInReady ? "LinkedIn bağlı" : "Tanıtım profili"}</span>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: BookOpenText, value: "12", label: "Paylaşılan kaynak", color: "text-[#2457d6] bg-[#e8efff]" },
              { icon: UsersRound, value: "5", label: "Katıldığı topluluk", color: "text-[#2d8a62] bg-[#e5f6ee]" },
              { icon: Award, value: "248", label: "Kaynak indirmesi", color: "text-[#79590b] bg-[#fff1c9]" },
            ].map((item) => (
              <div key={item.label} className="rounded-[20px] border border-[#dfe5ef] bg-white p-4"><span className={`grid size-9 place-items-center rounded-xl ${item.color}`}><item.icon className="size-4" /></span><p className="mt-4 font-heading text-2xl font-bold tracking-[-0.04em] text-[#13213c]">{item.value}</p><p className="mt-1 text-[10px] font-bold text-[#7b879c]">{item.label}</p></div>
            ))}
          </section>

          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-6">
            <div className="flex items-center justify-between"><div><p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Hakkımda</p><h2 className="mt-1 font-heading text-lg font-bold text-[#13213c]">Üretmeyi ve paylaşmayı seviyorum</h2></div><Sparkles className="size-5 text-[#f5b942]" /></div>
            <p className="mt-4 text-sm font-medium leading-7 text-[#5e6b83]">{viewer.bio}</p>
            <div className="mt-5 flex flex-wrap gap-2">{viewer.skills.map((skill) => <span key={skill} className="rounded-lg border border-[#dfe5ef] bg-[#f7f9fc] px-3 py-1.5 text-[10px] font-extrabold text-[#46536b]">{skill}</span>)}</div>
            {viewer.portfolioUrl && <a href={viewer.portfolioUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex text-xs font-extrabold text-[#2457d6] hover:underline">Portfolyoyu aç</a>}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="font-heading text-base font-bold text-[#13213c]">Profil gücü</h2><span className="font-mono text-xs font-bold text-[#2457d6]">%{linkedInReady ? 82 : 64}</span></div>
            <Progress value={linkedInReady ? 82 : 64} className="mt-3 h-2" />
            <div className="mt-5 space-y-3">
              {[{ done: linkedInReady, text: linkedInReady ? "LinkedIn hesabını bağladın" : "LinkedIn hesabını bağla" }, { done: true, text: "Bölüm bilgini ekledin" }, { done: Boolean(viewer.portfolioUrl), text: viewer.portfolioUrl ? "Portfolyo bağlantısı ekledin" : "Portfolyo bağlantısı ekle" }, { done: false, text: "İki proje paylaş" }].map((item) => <div key={item.text} className="flex items-center gap-2.5 text-[11px] font-bold text-[#5f6c83]"><span className={`grid size-5 place-items-center rounded-full ${item.done ? "bg-[#e5f6ee] text-[#2d8a62]" : "bg-[#f1f4f8] text-[#9aa5b7]"}`}>{item.done ? <CheckCircle2 className="size-3.5" /> : <span className="size-1 rounded-full bg-current" />}</span>{item.text}</div>)}
            </div>
          </section>

          <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Kariyer hedefi</p>
            <div className="mt-4 flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]"><BriefcaseBusiness className="size-5" /></span><div><p className="text-xs font-extrabold text-[#273550]">Frontend stajı arıyor</p><p className="mt-1 text-[10px] font-semibold leading-5 text-[#7b879c]">Temmuz–Eylül · Isparta / uzaktan</p></div></div>
          </section>
        </aside>
      </div>
    </>
  );
}
