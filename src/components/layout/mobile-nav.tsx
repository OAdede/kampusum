"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ContactRound, Home, MessageCircle, UserRound } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Bugün", icon: Home },
  { href: "/ogrenciler", label: "Öğrenciler", icon: ContactRound },
  { href: "/mesajlar", label: "Mesajlar", icon: MessageCircle },
  { href: "/etkinlikler", label: "Etkinlik", icon: CalendarDays },
  { href: "/profil", label: "Profil", icon: UserRound },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-3 bottom-3 z-50 grid grid-cols-5 rounded-2xl border border-white/10 bg-[#13213c]/95 px-1.5 py-1.5 shadow-2xl backdrop-blur md:hidden" aria-label="Mobil gezinme">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[9px] font-bold transition-colors ${active ? "bg-white text-[#13213c]" : "text-white/55"}`}
          >
            <Icon className="size-[18px]" strokeWidth={active ? 2.5 : 1.8} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
