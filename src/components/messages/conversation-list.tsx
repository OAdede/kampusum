import Link from "next/link";
import { UserRoundPlus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { ConversationSummary } from "@/lib/social-types";

function timeLabel(value: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(new Date(value));
}

export function ConversationList({ items, activeId }: { items: ConversationSummary[]; activeId?: string }) {
  if (items.length === 0) {
    return <div className="grid min-h-72 place-items-center p-6 text-center"><div><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#e8efff] text-[#2457d6]"><UserRoundPlus className="size-5" /></span><h2 className="mt-4 font-heading text-lg font-bold text-[#13213c]">Sohbet başlatmaya hazırsın</h2><p className="mx-auto mt-2 max-w-xs text-xs font-medium leading-5 text-[#7b879c]">Mesajlaşma, karşılıklı bağlantı kabul edildikten sonra açılır.</p><Link href="/baglantilar" className="mt-4 inline-flex rounded-xl bg-[#13213c] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#2457d6]">Bağlantılara git</Link></div></div>;
  }
  return (
    <div className="space-y-1.5 p-2">
      {items.map((item) => {
        const active = item.id === activeId;
        return <Link key={item.id} href={`/mesajlar/${encodeURIComponent(item.id)}`} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-[16px] p-3 transition ${active ? "bg-[#e8efff] ring-1 ring-[#b9d2ff]" : "hover:bg-[#f5f7fb]"}`}>
          <Avatar className="size-11 border border-[#dfe5ef]"><AvatarImage src={item.person.image || undefined} alt="" /><AvatarFallback className="bg-white text-[11px] font-extrabold text-[#2457d6]">{item.person.initials}</AvatarFallback></Avatar>
          <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><strong className="truncate text-sm text-[#24324d]">{item.person.name}</strong><span className="shrink-0 font-mono text-[8px] text-[#8a95a7]">{timeLabel(item.lastMessageAt)}</span></span><span className="mt-1 flex items-center gap-2"><span className={`line-clamp-1 flex-1 text-[11px] ${item.unreadCount ? "font-extrabold text-[#33405a]" : "font-medium text-[#8792a6]"}`}>{item.lastMessage}</span>{item.unreadCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-[#2457d6] px-1 text-[9px] font-extrabold leading-5 text-white">{Math.min(item.unreadCount, 99)}</span>}</span></span>
        </Link>;
      })}
    </div>
  );
}
