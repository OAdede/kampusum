"use client";

import { useState } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ScheduleEntry } from "@/lib/mock-data";

const accentClasses = {
  blue: "bg-[#2457d6]",
  mint: "bg-[#62b48d]",
  saffron: "bg-[#f5b942]",
  coral: "bg-[#f26b5b]",
};

interface CampusRouteProps {
  entries: ScheduleEntry[];
}

export function CampusRoute({ entries }: CampusRouteProps) {
  const [programOpen, setProgramOpen] = useState(false);

  return (
    <>
      <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.05)]">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Günün rotası</p>
          <h2 className="mt-1.5 font-heading text-lg font-bold tracking-[-0.035em] text-[#13213c]">{entries.length} durağın var</h2>
        </div>
        <span className="grid size-9 place-items-center rounded-xl bg-[#edf3ff] font-mono text-[10px] font-bold text-[#2457d6]">{Math.min(3, entries.length)}/{entries.length}</span>
      </div>

      <div className="relative mt-5">
        <div className="absolute bottom-5 left-[6px] top-3 w-px bg-[#dfe5ef]" />
        {entries.map((entry) => (
          <div key={entry.id} className="relative grid grid-cols-[14px_48px_1fr] gap-2.5 pb-5 last:pb-0">
            <span className={`relative z-10 mt-1 size-[13px] rounded-full border-[3px] border-white ${accentClasses[entry.accent]} ring-1 ring-[#dfe5ef]`} />
            <span className="pt-0.5 font-mono text-[10px] font-semibold text-[#7b879c]">{entry.time}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-[12px] font-extrabold text-[#273550]">{entry.title}</p>
                {entry.current && <Badge className="h-4 rounded px-1.5 text-[8px]">Sırada</Badge>}
              </div>
              <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-[#8993a6]"><MapPin className="size-3" />{entry.location}{entry.code ? ` · ${entry.code}` : ""}</p>
            </div>
          </div>
        ))}
        {entries.length === 0 && <p className="rounded-xl border border-dashed border-[#cfd7e4] px-4 py-7 text-center text-xs font-bold text-[#7b879c]">Programında yaklaşan bir durak yok.</p>}
      </div>

        <Button
          type="button"
          variant="ghost"
          onClick={() => setProgramOpen(true)}
          className="mt-5 h-auto w-full justify-between rounded-xl bg-[#f1f4f8] px-3.5 py-3 text-xs font-extrabold text-[#33405a] hover:bg-[#e8edf5]"
        >
          Haftalık program
          <ArrowUpRight className="size-4 text-[#2457d6]" />
        </Button>
      </section>

      <Dialog open={programOpen} onOpenChange={setProgramOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Bugünün programı</DialogTitle>
            <DialogDescription>Derslerin, etkinliklerin ve teslimlerin tek zaman çizelgesinde.</DialogDescription>
          </DialogHeader>
          <div className="mt-3 grid gap-2">
            {entries.map((entry) => (
              <div key={entry.id} className="grid grid-cols-[54px_1fr] gap-3 rounded-xl border border-[#e5eaf2] bg-[#f8f9fc] p-3">
                <span className="font-mono text-[11px] font-bold text-[#2457d6]">{entry.time}</span>
                <div>
                  <p className="text-xs font-extrabold text-[#273550]">{entry.title}</p>
                  <p className="mt-1 text-[10px] font-semibold text-[#7b879c]">{entry.endTime} · {entry.location}{entry.code ? ` · ${entry.code}` : ""}</p>
                </div>
              </div>
            ))}
            {entries.length === 0 && <p className="rounded-xl border border-dashed border-[#cfd7e4] px-4 py-7 text-center text-xs font-bold text-[#7b879c]">Programın şu an boş.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
