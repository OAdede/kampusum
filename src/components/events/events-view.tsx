"use client";

import { useMemo, useState } from "react";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { RsvpButton } from "@/components/events/rsvp-button";
import { ManageEventActions } from "@/components/events/manage-event-actions";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { CampusEvent } from "@/lib/mock-data";
import { ReportButton } from "@/components/moderation/report-button";

const accentClasses = {
  blue: "bg-[#2457d6] text-white",
  mint: "bg-[#bfe7d5] text-[#174f39]",
  saffron: "bg-[#f5b942] text-[#3f2f08]",
  coral: "bg-[#f26b5b] text-white",
  violet: "bg-[#7666dc] text-white",
};

interface EventsViewProps {
  events: CampusEvent[];
  initialRsvpIds: string[];
}

export function EventsView({ events, initialRsvpIds }: EventsViewProps) {
  const [filter, setFilter] = useState("Tümü");
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "LOCAL" | "GLOBAL">("ALL");
  const filters = useMemo(() => ["Tümü", ...new Set(events.map((event) => event.category))], [events]);
  const shown = useMemo(() => events.filter((event) =>
    (filter === "Tümü" || event.category === filter) &&
    (scopeFilter === "ALL" || (event.scope || "LOCAL") === scopeFilter)
  ), [events, filter, scopeFilter]);

  return (
    <div>
      {/* Both filter rows started with a button labelled "Tümü"; each axis now
          carries a visible name, and the wrappers are real groups rather than a
          bare div with an aria-label that assistive tech ignores. */}
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[18px] border border-[#dfe5ef] bg-white p-2" role="group" aria-label="Etkinlik kapsamı">
        <span className="self-center font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">Kapsam</span>
        {([
          { value: "ALL", label: "Tümü" },
          { value: "LOCAL", label: "Kampüsüm" },
          { value: "GLOBAL", label: "Tüm Kampüsler" },
        ] as const).map((option) => (
          <Button key={option.value} variant={scopeFilter === option.value ? "default" : "ghost"} size="sm" onClick={() => setScopeFilter(option.value)} aria-pressed={scopeFilter === option.value} className="h-9 rounded-xl px-3.5 text-[11px] font-extrabold">{option.label}</Button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Etkinlik türü">
        <span className="self-center font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">Tür</span>
        {filters.map((item) => (
          <Button key={item} variant={filter === item ? "default" : "outline"} size="sm" onClick={() => setFilter(item)} aria-pressed={filter === item} className="h-9 rounded-xl px-3.5 text-[11px] font-extrabold">{item}</Button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((event) => {
          const fill = event.capacity ? Math.min(100, Math.round((event.attendeeCount / event.capacity) * 100)) : null;
          return (
            <article id={`event-${event.id}`} key={event.id} className="scroll-mt-24 overflow-hidden rounded-[24px] border border-[#dfe5ef] bg-white shadow-[0_12px_38px_rgba(38,55,88,.05)] target:ring-2 target:ring-[#2457d6]">
              <div className={`relative min-h-40 p-5 ${accentClasses[event.accent]}`}>
                <div className="flex flex-wrap gap-2"><span className="inline-flex rounded-full bg-white/18 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.13em] backdrop-blur">{event.category}</span>{event.scope === "GLOBAL" && <span className="inline-flex rounded-full bg-white/85 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.13em] text-[#13213c]">Tüm Kampüsler</span>}</div>
                {event.cancelled && <span className="absolute right-5 top-5 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#a34d45]">İPTAL</span>}
                <div className="mt-7 flex items-end gap-4">
                  <div className="rounded-2xl bg-white px-3.5 py-2 text-center text-[#13213c] shadow-sm"><p className="font-mono text-[9px] font-bold">{event.month}</p><p className="font-heading text-2xl font-bold leading-7">{event.day}</p></div>
                  <h2 className="max-w-[250px] text-balance font-heading text-xl font-bold leading-6 tracking-[-0.035em]">{event.title}</h2>
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs font-extrabold text-[#33405a]">{event.organizer}</p>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#768198]"><MapPin className="size-3.5 text-[#2457d6]" />{event.location} · {event.time}</p>
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-[#7b879c]"><span className="flex items-center gap-1"><Users className="size-3.5" />{event.attendeeCount} katılımcı</span>{fill !== null && <span>%{fill} dolu</span>}</div>
                  {fill !== null ? <Progress value={fill} className="h-1.5" /> : <p className="text-[9px] font-semibold text-[#9aa5b7]">Kontenjan sınırı yok</p>}
                </div>
                <div className="mt-5 flex items-center justify-end gap-1">{event.canManage ? <ManageEventActions event={event} /> : <ReportButton subjectType="EVENT" subjectId={event.id} subjectLabel={event.title} />}{!event.cancelled && <RsvpButton eventId={event.id} initialRsvpIds={initialRsvpIds} />}</div>
              </div>
            </article>
          );
        })}
      </div>
      {shown.length === 0 && <div className="rounded-[24px] border border-dashed border-[#cfd7e4] bg-white/60 px-6 py-16 text-center"><CalendarDays className="mx-auto size-8 text-[#9aa5b7]" /><p className="mt-3 text-sm font-bold text-[#33405a]">{events.length === 0 ? "Kampüs takvimi henüz boş" : "Bu kategoride yaklaşan etkinlik yok."}</p>{events.length === 0 && <p className="mx-auto mt-2 max-w-sm text-xs font-medium leading-5 text-[#7b879c]">Öğrencilerin katılabileceği ilk atölyeyi, buluşmayı veya etkinliği sen ekleyebilirsin.</p>}</div>}
    </div>
  );
}
