"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Compass, ContactRound, Home, MessageCircle, ShieldCheck, UserRound } from "lucide-react";
import type { Viewer } from "@/lib/mock-data";

const items = [
  { href: "/dashboard", label: "Bugün", icon: Home },
  { href: "/ogrenciler", label: "Öğrenciler", icon: ContactRound },
  { href: "/mesajlar", label: "Mesajlar", icon: MessageCircle },
  { href: "/etkinlikler", label: "Etkinlik", icon: CalendarDays },
  { href: "/profil", label: "Profil", icon: UserRound },
];

export function getMobileNavItems(systemRole: Viewer["systemRole"]) {
  const managementItem = {
    href: "/yonetim/moderasyon",
    label: systemRole === "ADMIN" ? "Yönetim" : "Moderasyon",
    icon: ShieldCheck,
    management: true,
  };
  if (systemRole === "ADMIN") {
    return [
      { ...managementItem, label: "Yönetim" },
      { href: "/akis", label: "Akışlar", icon: Compass, management: false },
      { ...items[4], management: false },
    ];
  }

  const visibleItems = systemRole === "STUDENT"
    ? items.map((item) => ({ ...item, management: false }))
    : [
        { ...items[0], management: false },
        managementItem,
        ...items.slice(2).map((item) => ({ ...item, management: false })),
      ];

  return visibleItems;
}

export function MobileNav({
  systemRole,
  unreadMessageCount = 0,
}: {
  systemRole: Viewer["systemRole"];
  unreadMessageCount?: number;
}) {
  const pathname = usePathname();
  const visibleItems = getMobileNavItems(systemRole);
  const [liveUnreadMessageCount, setLiveUnreadMessageCount] = useState(unreadMessageCount);

  useEffect(() => {
    const updateUnreadCount = (event: Event) => {
      const count = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof count === "number") setLiveUnreadMessageCount(Math.max(0, count));
    };
    window.addEventListener("kampusum:unread-messages", updateUnreadCount);
    return () => window.removeEventListener("kampusum:unread-messages", updateUnreadCount);
  }, []);

  return (
    <nav className={`fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 grid ${visibleItems.length === 3 ? "grid-cols-3" : "grid-cols-5"} rounded-2xl border border-white/10 bg-[#13213c]/95 px-1.5 py-1.5 shadow-2xl backdrop-blur md:hidden`} aria-label="Mobil gezinme">
      {visibleItems.map((item) => {
        const active = item.management
          ? pathname.startsWith("/yonetim")
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            data-testid={item.management ? "mobile-management-link" : undefined}
            aria-current={active ? "page" : undefined}
            aria-label={item.management ? `${item.label} sayfasını aç` : undefined}
            className={`relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[9px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#83a6ff] ${
              active
                ? "bg-white text-[#13213c]"
                : item.management
                  ? "text-[#bfe7d5] hover:bg-white/8"
                  : "text-white/55 hover:bg-white/8 hover:text-white"
            }`}
          >
            <Icon className="size-[18px]" strokeWidth={active ? 2.5 : 1.8} />
            {item.href === "/mesajlar" && liveUnreadMessageCount > 0 && (
              <span className="absolute left-1/2 top-1 grid min-w-4 translate-x-1 place-items-center rounded-full bg-[#f26b5b] px-1 text-[8px] font-extrabold leading-4 text-white ring-2 ring-[#13213c]">
                {Math.min(liveUnreadMessageCount, 99)}
              </span>
            )}
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
