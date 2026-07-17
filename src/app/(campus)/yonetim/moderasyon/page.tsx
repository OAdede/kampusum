import { notFound } from "next/navigation";
import { EventCandidateQueue } from "@/components/moderation/event-candidate-queue";
import { EventSourceHealth } from "@/components/moderation/event-source-health";
import { ModerationQueue } from "@/components/moderation/moderation-queue";
import { SuspendedUsers } from "@/components/moderation/suspended-users";
import { getEventSourceHealth, getPendingEventCandidates } from "@/lib/event-moderation";
import { getModerationQueue, getSuspendedUsers } from "@/lib/moderation";
import { requireCampusViewer } from "@/lib/viewer";

export default async function ModerationPage() {
  const viewer = await requireCampusViewer();
  if (!viewer || viewer.systemRole === "STUDENT") notFound();
  const [items, suspendedUsers, eventCandidates, eventSources] = await Promise.all([
    getModerationQueue(viewer),
    getSuspendedUsers(viewer),
    getPendingEventCandidates(viewer),
    getEventSourceHealth(viewer),
  ]);

  return (
    <div className="mx-auto max-w-[1120px]">
      <header className="mb-6">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">Güven ve topluluk</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.04em] text-[#13213c]">Moderasyon kuyruğu</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#63708a]">Kullanıcı bildirimlerini kanıta göre incele. Her karar kampüs, içerik ve moderatör bilgisiyle kayıt altına alınır.</p>
      </header>
      <EventCandidateQueue initialCandidates={eventCandidates} />
      <ModerationQueue initialItems={items} />
      <SuspendedUsers initialUsers={suspendedUsers} />
      {viewer.systemRole === "ADMIN" && <EventSourceHealth initialSources={eventSources} />}
    </div>
  );
}
