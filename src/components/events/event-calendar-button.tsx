"use client";

import { CalendarPlus, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { usePersistentSet } from "@/hooks/use-persistent-set";
import type { CampusEvent } from "@/lib/mock-data";

interface EventCalendarButtonProps {
  events: CampusEvent[];
  initialRsvpIds: string[];
}

export function EventCalendarButton({ events, initialRsvpIds }: EventCalendarButtonProps) {
  const { items } = usePersistentSet("kampusum-rsvps", initialRsvpIds);
  const selectedEvents = events.filter((event) => items.has(event.id));

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" className="rounded-xl bg-white text-xs font-extrabold" />}>
        <CalendarPlus className="size-4" />Takvimime bak
      </DialogTrigger>
      <DialogContent className="rounded-[24px] sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Etkinlik takvimim</DialogTitle>
          <DialogDescription>Programa eklediğin kampüs etkinlikleri burada görünür.</DialogDescription>
        </DialogHeader>
        <div className="mt-3 grid gap-3">
          {selectedEvents.length > 0 ? selectedEvents.map((event) => (
            <article key={event.id} className="rounded-xl border border-[#e3e8f0] bg-[#f8f9fc] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-[#273550]">{event.title}</p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-[#7b879c]"><MapPin className="size-3" />{event.location}</p>
                </div>
                <span className="rounded-lg bg-[#e8efff] px-2 py-1 font-mono text-[9px] font-bold text-[#2457d6]">{event.day} {event.month} · {event.time}</span>
              </div>
            </article>
          )) : (
            <div className="rounded-xl border border-dashed border-[#cfd7e4] bg-[#f8f9fc] px-5 py-8 text-center">
              <p className="text-sm font-bold text-[#33405a]">Takvimin henüz boş.</p>
              <p className="mt-1 text-xs text-[#7b879c]">Beğendiğin etkinliklerde “Programa ekle” düğmesini kullanabilirsin.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
