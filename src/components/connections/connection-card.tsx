import Link from "next/link";
import { ArrowUpRight, GraduationCap } from "lucide-react";
import { ConnectionActions } from "@/components/connections/connection-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ConnectionItem } from "@/lib/social-types";

export function ConnectionCard({ item }: { item: ConnectionItem }) {
  return (
    <article className="group rounded-[22px] border border-[#dfe5ef] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#b9d2ff] hover:shadow-[0_16px_40px_rgba(19,33,60,0.07)] sm:p-5">
      <div className="flex items-start gap-4">
        <Avatar className="size-12 border border-[#dfe5ef]">
          {item.person.image && <AvatarImage src={item.person.image} alt="" />}
          <AvatarFallback className="bg-[#e8efff] text-xs font-extrabold text-[#2457d6]">{item.person.initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <Link href={`/ogrenciler/${encodeURIComponent(item.person.id)}`} className="inline-flex max-w-full items-center gap-1 font-heading text-base font-bold text-[#13213c] hover:text-[#2457d6]">
            <span className="truncate">{item.person.name}</span><ArrowUpRight className="size-3.5 shrink-0 opacity-0 transition group-hover:opacity-100" />
          </Link>
          <p className="mt-1 line-clamp-1 text-xs font-semibold text-[#63708a]">{item.person.headline}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[10px] font-bold text-[#8792a6]"><GraduationCap className="size-3.5 text-[#f5b942]" />{item.person.department}</p>
        </div>
      </div>
      <div className="mt-4 border-t border-[#edf0f5] pt-4">
        <ConnectionActions userId={item.person.id} userName={item.person.name} initialConnection={item} compact />
      </div>
    </article>
  );
}
