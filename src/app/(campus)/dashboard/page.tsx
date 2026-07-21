import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock3, MapPin, Navigation, Sparkles } from "lucide-react";
import { CampusRoute } from "@/components/dashboard/campus-route";
import { CampusStarter } from "@/components/dashboard/campus-starter";
import { FeedPostCard } from "@/components/dashboard/feed-post-card";
import { RsvpButton } from "@/components/events/rsvp-button";
import { CampusLinksCard } from "@/components/layout/CampusLinksCard";
import { Badge } from "@/components/ui/badge";
import { getCampusStarterPresence, getEventsPageData, getFeedPageData, getScheduleEntries } from "@/lib/campus-data";
import { getCurrentCampusLinks } from "@/lib/campus-links";
import { selectFeaturedEvent } from "@/lib/featured-event";
import { getCampusExperienceViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Bugün" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ yeni?: string | string[] }>;
}) {
  const viewer = await getCampusExperienceViewer();
  if (viewer?.systemRole === "ADMIN") redirect("/yonetim/moderasyon");

  const params = await searchParams;
  const [feed, eventData, schedule, starterPresence, campusLinks] = await Promise.all([
    getFeedPageData(),
    getEventsPageData(),
    getScheduleEntries(),
    getCampusStarterPresence(),
    getCurrentCampusLinks(),
  ]);
  const featuredEvent = selectFeaturedEvent(eventData.events);
  const nextStop = schedule.find((entry) => entry.current) || schedule[0];
  const starterState = {
    feedEmpty: feed.posts.length === 0,
    eventsEmpty: !featuredEvent,
    communitiesEmpty: !starterPresence.hasCommunities,
    resourcesEmpty: !starterPresence.hasResources,
    scheduleEmpty: schedule.length === 0,
  };
  const starterAreaCount = Object.values(starterState).filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <section className="relative overflow-hidden rounded-[26px] bg-[#13213c] p-6 text-white sm:p-7">
          <div className="absolute -right-12 -top-16 size-52 rounded-full border-[34px] border-white/[0.045]" />
          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9db5f7]">
                <span className="size-1.5 rounded-full bg-[#f5b942]" />
                {nextStop ? `Sıradaki ${nextStop.kind.toLocaleLowerCase("tr-TR")}` : "Bugünün programı"}
              </div>
              <h1 className="mt-4 text-balance font-heading text-3xl font-bold tracking-[-0.045em] sm:text-4xl">{nextStop ? `${nextStop.title} başlıyor.` : "Bugün programın sakin."}</h1>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-white/60">
                {nextStop && <><span className="flex items-center gap-1.5"><Clock3 className="size-4 text-[#f5b942]" />{nextStop.time}–{nextStop.endTime}</span><span className="flex items-center gap-1.5"><MapPin className="size-4 text-[#f5b942]" />{nextStop.location}</span>{nextStop.code && <span className="font-mono">{nextStop.code}</span>}</>}
              </div>
            </div>
            {nextStop && <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${nextStop?.location || "kampüs"} kampüs`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-[#13213c] transition-transform hover:-translate-y-0.5"
            >
              <Navigation className="size-4 text-[#2457d6]" /> Yol tarifi
            </a>}
          </div>
        </section>

        {starterAreaCount >= 2 && <CampusStarter {...starterState} readOnly={Boolean(viewer?.adminPreview)} />}

        {(featuredEvent || starterAreaCount < 2) && <section className="flex items-start gap-3 rounded-[20px] border border-[#ead891] bg-[#fff5d5] p-4 sm:items-center">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f5b942] text-[#3f2f08]"><Sparkles className="size-4" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#4e3b0c]">{featuredEvent ? `${featuredEvent.title} yaklaşıyor` : "Kampüs takvimi öğrencilerle büyür"}</p>
            <p className="mt-1 text-[11px] font-semibold leading-5 text-[#80641e]">{featuredEvent ? `${featuredEvent.day} ${featuredEvent.month} · ${featuredEvent.time} · ${featuredEvent.location}` : "Bir atölye, buluşma veya etkinlik biliyorsan kampüs takvimine ekleyebilirsin."}</p>
          </div>
          <Link href={featuredEvent || viewer?.adminPreview ? "/etkinlikler" : "/etkinlikler?yeni=1"} className="hidden items-center gap-1 text-xs font-extrabold text-[#6a4e08] sm:flex">{featuredEvent ? "İncele" : viewer?.adminPreview ? "Etkinlik alanını gör" : "Etkinlik ekle"} <ArrowRight className="size-3.5" /></Link>
        </section>}

        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Kampüsten</p>
              <h2 className="mt-1 font-heading text-xl font-bold tracking-[-0.035em] text-[#13213c]">Akışında yeni</h2>
            </div>
            <Link href="/akis" className="flex items-center gap-1 text-xs font-extrabold text-[#2457d6]">Tümünü gör <ArrowRight className="size-3.5" /></Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {feed.posts.slice(0, 2).map((post, index) => <FeedPostCard key={post.id} post={post} compact imagePriority={index === 0} initialLikedPostIds={feed.likedPostIds} initialSavedPostIds={feed.savedPostIds} />)}
          </div>
          {feed.posts.length === 0 && <div className="rounded-[22px] border border-dashed border-[#cfd7e4] bg-white/60 px-5 py-10 text-center"><p className="text-sm font-bold text-[#63708a]">Akış henüz boş. {viewer?.adminPreview ? "Öğrenciler paylaşım yaptığında burada görünecek." : "İlk paylaşımı sen yapabilirsin."}</p><Link href={viewer?.adminPreview ? "/akis" : "/akis?yeni=1"} className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#2457d6]">{viewer?.adminPreview ? "Akış alanını gör" : "Paylaşım yaz"} <ArrowRight className="size-3.5" /></Link></div>}
        </section>
      </div>

      <aside className="space-y-5">
        <CampusRoute entries={schedule} initialAddOpen={params.yeni === "program"} />
        <CampusLinksCard universityName={campusLinks.universityName} links={campusLinks.links} />
        {featuredEvent ? <section className="overflow-hidden rounded-[24px] border border-[#dfe5ef] bg-white shadow-[0_12px_38px_rgba(38,55,88,.05)]">
          <div className="flex gap-4 bg-[#edf3ff] p-5">
            <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#2457d6] text-center text-white">
              <span className="font-mono text-[9px] font-bold tracking-wider">{featuredEvent.month}</span>
              <span className="-mt-2 font-heading text-xl font-bold">{featuredEvent.day}</span>
            </div>
            <div className="min-w-0">
              <Badge className="mb-2 h-5 rounded-md bg-white text-[8px] text-[#2457d6] hover:bg-white">ÖNE ÇIKAN</Badge>
              <h2 className="text-balance font-heading text-[15px] font-bold leading-5 text-[#13213c]">{featuredEvent.title}</h2>
            </div>
          </div>
          <div className="p-5">
            <p className="text-[11px] font-semibold leading-5 text-[#63708a]">{featuredEvent.time} · {featuredEvent.location}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#7b879c]">{featuredEvent.attendeeCount} öğrenci katılıyor</span>
              <RsvpButton eventId={featuredEvent.id} compact initialRsvpIds={eventData.rsvpIds} />
            </div>
          </div>
        </section> : <section className="rounded-[24px] border border-dashed border-[#cfd7e4] bg-white/60 p-6 text-center"><p className="text-sm font-bold text-[#63708a]">Yaklaşan etkinlik bulunmuyor.</p><Link href={viewer?.adminPreview ? "/etkinlikler" : "/etkinlikler?yeni=1"} className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#2457d6]">{viewer?.adminPreview ? "Etkinlik alanını gör" : "Etkinlik ekle"} <ArrowRight className="size-3.5" /></Link></section>}
      </aside>
    </div>
  );
}
