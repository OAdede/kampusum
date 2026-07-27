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
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Viewer } from "@/lib/mock-data";

const campusNavItems = [
  { href: "/dashboard", label: "Bugün", icon: Home },
  { href: "/akis", label: "Kampüs akışı", icon: Compass },
  { href: "/ogrenciler", label: "Öğrenciler", icon: ContactRound },
  { href: "/baglantilar", label: "Bağlantılarım", icon: UserRoundPlus },
  { href: "/mesajlar", label: "Mesajlar", icon: MessagesSquare },
  { href: "/etkinlikler", label: "Etkinlikler", icon: CalendarDays },
  { href: "/topluluklar", label: "Topluluklar", icon: UsersRound },
  { href: "/kaynaklar", label: "Kaynaklar", icon: BookOpenText },
];

const adminNavItems = [
  { href: "/yonetim/moderasyon", label: "Yönetim merkezi", icon: ShieldCheck },
  { href: "/akis", label: "Kampüs akışları", icon: Compass },
];

interface AppSidebarProps {
  viewer: Viewer;
}

export function AppSidebar({ viewer }: AppSidebarProps) {
  const pathname = usePathname();
  const isAdminPreview = useAdminPreview();
  const navItems = viewer.systemRole === "ADMIN" ? adminNavItems : campusNavItems;

  return (
    <aside
      data-testid="desktop-sidebar"
      className="sticky top-0 hidden h-dvh min-h-0 w-[248px] self-start grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden border-r border-white/10 bg-[#13213c] px-4 pb-3 pt-4 text-white md:grid"
    >
      <div className="px-2 pb-3">
        <BrandMark inverted />
      </div>

      <nav
        data-sidebar-scroll-region
        className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain py-2 pr-1 [scrollbar-color:rgba(255,255,255,.38)_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin]"
        aria-label="Ana gezinme"
      >
        <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35 [@media(max-height:700px)]:mb-1">
          {viewer.systemRole === "ADMIN" ? "Platform" : "Kampüs"}
        </p>
        <div className="grid gap-0.5">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] [@media(max-height:700px)]:py-1.5 ${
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
        </div>
      </nav>

      <div
        data-sidebar-persistent-actions
        className="w-full min-w-0 max-w-full shrink-0 space-y-2 border-t border-white/10 bg-[#13213c] pt-2 [@media(max-height:700px)]:space-y-1.5"
      >
        {viewer.systemRole === "MODERATOR" && (
          <Link
            href="/yonetim/moderasyon"
            aria-current={pathname.startsWith("/yonetim") ? "page" : undefined}
            className={`group mt-1 flex w-full min-w-0 max-w-full items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] [@media(max-height:700px)]:py-1.5 ${
              pathname.startsWith("/yonetim")
                ? "bg-[#bfe7d5] text-[#174f39]"
                : "text-white/65 hover:bg-white/8 hover:text-white"
            }`}
          >
            <ShieldCheck className="size-[18px] shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              Moderasyon
            </span>
          </Link>
        )}

        {viewer.systemRole !== "ADMIN" && !isAdminPreview && <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href="/kaynaklar?yeni=1"
                className="inline-flex h-11 w-full min-w-0 max-w-full items-center justify-start gap-3 rounded-xl bg-[#f5b942] px-3 text-sm font-bold text-[#362804] transition-colors hover:bg-[#ffd467] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] [@media(max-height:700px)]:h-10"
              />
            }
          >
            <Plus className="size-[18px]" />
            Kaynak paylaş
          </TooltipTrigger>
          <TooltipContent side="right">Not, sunum veya bağlantı ekle</TooltipContent>
        </Tooltip>}

        <Link
          data-sidebar-profile
          href="/profil"
          aria-label={`${viewer.name} profilini aç`}
          className="flex w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.055] p-3 transition-colors hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] [@media(max-height:700px)]:gap-2 [@media(max-height:700px)]:p-2"
        >
          <Avatar className="size-9 shrink-0 border border-white/15 [@media(max-height:700px)]:size-8">
            {viewer.image && <AvatarImage src={viewer.image} alt="" />}
            <AvatarFallback className="bg-[#2457d6] text-xs font-bold text-white">
              {viewer.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{viewer.name}</p>
            <p
              className="truncate text-xs font-medium text-white/70 [@media(max-height:620px)]:hidden"
              title={viewer.systemRole === "ADMIN" ? "Platform yöneticisi · Tüm Kampüsler" : viewer.university?.name}
            >
              {viewer.systemRole === "ADMIN"
                ? "Platform yöneticisi · Tüm Kampüsler"
                : viewer.university?.name || "Üniversite eklenmedi"}
            </p>
            {viewer.systemRole !== "ADMIN" && viewer.department && (
              <p className="mt-0.5 truncate text-xs text-white/55 [@media(max-height:680px)]:hidden" title={viewer.department}>
                {viewer.department}
              </p>
            )}
          </div>
          <ChevronRight className="size-4 shrink-0 text-white/25" aria-hidden="true" />
        </Link>

        {!isAdminPreview && (
          <SignOutButton className="flex w-full min-w-0 items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold text-white/65 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] disabled:opacity-60 [@media(max-height:700px)]:py-1.5" />
        )}
      </div>
    </aside>
  );
}
