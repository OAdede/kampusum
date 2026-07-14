import type { Metadata } from "next";
import { EventCalendarButton } from "@/components/events/event-calendar-button";
import { CreateEventDialog } from "@/components/events/create-event-dialog";
import { EventsView } from "@/components/events/events-view";
import { PageHeader } from "@/components/page-header";
import { getEventsPageData } from "@/lib/campus-data";

export const metadata: Metadata = { title: "Etkinlikler" };

export default async function EventsPage() {
  const { events, rsvpIds } = await getEventsPageData();
  return (
    <>
      <PageHeader
        eyebrow="Kampüs takvimi"
        title="Planına renk kat"
        description="Atölyeleri, kariyer buluşmalarını ve öğrenci etkinliklerini keşfet; katılacaklarını tek dokunuşla programına ekle."
        action={<div className="flex flex-wrap gap-2"><EventCalendarButton events={events} initialRsvpIds={rsvpIds} /><CreateEventDialog /></div>}
      />
      <EventsView events={events} initialRsvpIds={rsvpIds} />
    </>
  );
}
