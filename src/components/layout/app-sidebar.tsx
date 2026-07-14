"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenText,
  CalendarDays,
  ChevronRight,
  Compass,
  ContactRound,
  Home,
  MessagesSquare,
  Plus,
  ShieldCheck,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Viewer } from "@/lib/mock-data";

const navItems = [
  { href: "/dashboard", label: "Bugün", icon: Home },
  { href: "/akis", label: "Kampüs akışı", icon: Compass },
  { href: "/ogrenciler", label: "Öğrenciler", icon: ContactRound },
  { href: "/baglantilar", label: "Bağlantılarım", icon: UserRoundPlus },
  { href: "/mesajlar", label: "Mesajlar", icon: MessagesSquare },
  { href: "/etkinlikler", label: "Etkinlikler", icon: CalendarDays },
  { href: "/topluluklar", label: "Topluluklar", icon: UsersRound },
  { href: "/kaynaklar", label: "Kaynaklar", icon: BookOpenText },
  { href: "/profil", label: "Profilim", icon: UserRound },
];

interface AppSidebarProps {
  viewer: Viewer;
}

export function AppSidebar({ viewer }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] flex-col overflow-hidden border-r border-white/10 bg-[#13213c] px-4 py-5 text-white md:flex">
      <div className="px-2">
        <BrandMark inverted />
      </div>

      <nav className="mt-9 flex flex-1 flex-col gap-1" aria-label="Ana gezinme">
        <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
          Kampüs
        </p>
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] ${
                active
                  ? "bg-white text-[#13213c]"
                  : "text-white/65 hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon className="size-[18px]" strokeWidth={active ? 2.4 : 1.8} />
              <span>{item.label}</span>
              {active && <ChevronRight className="ml-auto size-4 text-[#2457d6]" />}
            </Link>
          );
        })}

        {viewer.systemRole !== "STUDENT" && (
          <Link
            href="/yonetim/moderasyon"
            aria-current={pathname.startsWith("/yonetim/moderasyon") ? "page" : undefined}
            className={`group mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] ${
              pathname.startsWith("/yonetim/moderasyon")
                ? "bg-[#bfe7d5] text-[#174f39]"
                : "text-white/65 hover:bg-white/8 hover:text-white"
            }`}
          >
            <ShieldCheck className="size-[18px]" />
            <span>Moderasyon</span>
          </Link>
        )}

        <div className="my-5 h-px bg-white/10" />

        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href="/kaynaklar?yeni=1"
                className="inline-flex h-11 items-center justify-start gap-3 rounded-xl bg-[#f5b942] px-3 text-sm font-bold text-[#362804] transition-colors hover:bg-[#ffd467] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff]"
              />
            }
          >
            <Plus className="size-[18px]" />
            Kaynak paylaş
          </TooltipTrigger>
          <TooltipContent side="right">Not, sunum veya bağlantı ekle</TooltipContent>
        </Tooltip>
      </nav>

      <div className="mb-3 rounded-2xl border border-white/10 bg-white/[0.055] p-3">
        <div className="flex items-center gap-3">
          <Avatar className="size-9 border border-white/15">
            {viewer.image && <AvatarImage src={viewer.image} alt="" />}
            <AvatarFallback className="bg-[#2457d6] text-xs font-bold text-white">
              {viewer.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{viewer.name}</p>
            <p className="truncate text-[11px] text-white/45" title={viewer.university?.name}>{viewer.university?.name || viewer.department}</p>
          </div>
        </div>
      </div>

      <p className="px-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/25">
        {viewer.department}
      </p>
    </aside>
  );
}
