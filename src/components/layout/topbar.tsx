"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CalendarDays, Compass, Heart, Inbox, Menu, MessageCircle, ShieldCheck, UserCheck, UserPlus } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { CommandSearch } from "@/components/layout/command-search";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { Viewer } from "@/lib/mock-data";
import type { CampusNotification } from "@/lib/mock-data";
import type { CampusSearchData } from "@/lib/campus-data";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";

interface TopbarProps {
  viewer: Viewer;
  dateLabel: string;
  searchData: CampusSearchData;
  notificationData: { items: CampusNotification[]; unreadCount: number };
  unreadMessageCount: number;
  embedded?: boolean;
}

function NotificationIcon({ type }: { type: CampusNotification["type"] }) {
  if (type === "POST_LIKE") return <Heart className="size-4" />;
  if (type === "POST_REPLY") return <MessageCircle className="size-4" />;
  if (type === "CONNECTION_REQUEST") return <UserPlus className="size-4" />;
  if (type === "CONNECTION_ACCEPTED") return <UserCheck className="size-4" />;
  if (type === "NEW_MESSAGE") return <MessageCircle className="size-4" />;
  if (type === "EVENT_UPDATED" || type === "EVENT_CANCELLED") return <CalendarDays className="size-4" />;
  return <ShieldCheck className="size-4" />;
}

export function Topbar({ viewer, dateLabel, searchData, notificationData, unreadMessageCount, embedded = false }: TopbarProps) {
  const isAdminPreview = useAdminPreview();
  const [notifications, setNotifications] = useState(notificationData.items);
  const [unreadCount, setUnreadCount] = useState(notificationData.unreadCount);
  const [messageUnreadCount, setMessageUnreadCount] = useState(unreadMessageCount);

  useEffect(() => {
    if (isAdminPreview) return;
    let active = true;
    let timer: number | undefined;
    let failures = 0;
    let controller: AbortController | null = null;
    const schedule = (delay: number) => {
      if (!active) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => void refresh(), delay);
    };
    const refresh = async () => {
      if (!active) return;
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch("/api/messages/unread", {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload = (await response.json()) as { count?: number };
        if (!response.ok || typeof payload.count !== "number") throw new Error("Unread count failed.");
        if (active) setMessageUnreadCount(payload.count);
        failures = 0;
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) failures += 1;
      } finally {
        schedule(document.visibilityState === "visible"
          ? Math.min(20_000 * 2 ** failures, 120_000)
          : 120_000);
      }
    };
    const onMessagesRead = () => {
      if (timer) window.clearTimeout(timer);
      void refresh();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") onMessagesRead();
    };
    window.addEventListener("kampusum:messages-read", onMessagesRead);
    document.addEventListener("visibilitychange", onVisibilityChange);
    schedule(20_000);
    return () => {
      active = false;
      controller?.abort();
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("kampusum:messages-read", onMessagesRead);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isAdminPreview]);

  const markAllRead = async () => {
    if (isAdminPreview) return;
    if (unreadCount === 0) return;
    const previous = notifications;
    const previousCount = unreadCount;
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
    try {
      const response = await fetch("/api/notifications/read", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true, ids: [] }),
      });
      if (!response.ok) throw new Error("Bildirimler güncellenemedi.");
    } catch {
      setNotifications(previous);
      setUnreadCount(previousCount);
    }
  };

  const markOneRead = async (id: string) => {
    if (isAdminPreview) return;
    const target = notifications.find((item) => item.id === id);
    if (!target || target.read) return;
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item));
    setUnreadCount((count) => Math.max(0, count - 1));
    try {
      const response = await fetch("/api/notifications/read", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: false, ids: [id] }),
        keepalive: true,
      });
      if (!response.ok) throw new Error("Bildirim güncellenemedi.");
    } catch {
      setNotifications((items) => items.map((item) => item.id === id ? target : item));
      setUnreadCount((count) => count + 1);
    }
  };

  return (
    <header className={`${embedded ? "relative" : "sticky top-0 z-40"} flex h-[72px] items-center border-b border-[#dfe5ef]/90 bg-[#f5f7fb]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8`}>
      <div className="flex w-full items-center gap-3">
        <div className="md:hidden">
          <BrandMark compact />
        </div>

        <div className="hidden min-w-0 sm:block md:flex-1">
          <p className="truncate text-[13px] font-semibold text-[#63708a]">{dateLabel}</p>
          <p className="truncate font-heading text-[16px] font-bold tracking-[-0.02em] text-[#13213c]">
            Merhaba, {viewer.name.split(" ")[0]}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          {viewer.systemRole === "ADMIN" ? (
            <Button
              nativeButton={false}
              render={<Link href="/akis" />}
              variant="outline"
              className="hidden rounded-xl border-[#dfe5ef] bg-white text-xs font-extrabold text-[#33405a] shadow-none sm:inline-flex"
            >
              <Compass className="size-4 text-[#2457d6]" />
              Kampüs akışları
            </Button>
          ) : (
            <CommandSearch data={searchData} />
          )}

          {viewer.systemRole !== "ADMIN" && <Button nativeButton={false} render={<Link href="/mesajlar" />} variant="outline" size="icon" className="relative size-10 rounded-xl border-[#dfe5ef] bg-white shadow-none">
            <MessageCircle className="size-4" />
            {messageUnreadCount > 0 && <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-[#f26b5b] px-1 text-[9px] font-extrabold leading-4 text-white ring-2 ring-[#f5f7fb]">{Math.min(messageUnreadCount, 99)}</span>}
            <span className="sr-only">Mesajları aç</span>
          </Button>}

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="icon" className="relative size-10 rounded-xl border-[#dfe5ef] bg-white shadow-none" />
              }
            >
              <Bell className="size-4" />
              {unreadCount > 0 && <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#f26b5b] ring-2 ring-white" />}
              <span className="sr-only">Bildirimleri aç</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 rounded-2xl p-2">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center justify-between px-2 py-2">
                  <span>Bildirimler</span>
                  {unreadCount > 0 ? (
                    <button type="button" onClick={() => void markAllRead()} className="rounded-md px-2 py-1 font-mono text-[10px] font-bold text-[#2457d6] hover:bg-[#edf3ff] focus-visible:outline-2 focus-visible:outline-[#2457d6]">
                      {unreadCount} yeni · tümünü oku
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] font-normal text-muted-foreground">Tümü okundu</span>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    render={<Link href={item.href || "/dashboard"} />}
                    onClick={() => void markOneRead(item.id)}
                    className={`cursor-pointer items-start gap-3 rounded-xl py-3 ${item.read ? "opacity-70" : "bg-[#f4f7ff]"}`}
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-[#e8efff] text-[#2457d6]">
                      <NotificationIcon type={item.type} />
                    </span>
                    <span className="min-w-0">
                      <strong className="block truncate text-xs">{item.title}</strong>
                      <span className="line-clamp-2 text-[11px] leading-4 text-muted-foreground">{item.body}</span>
                      <span className="mt-1 block font-mono text-[10px] text-[#8a95a7]">{item.time}</span>
                    </span>
                  </DropdownMenuItem>
                ))}
                {notifications.length === 0 && <div className="px-4 py-7 text-center"><Inbox className="mx-auto size-6 text-[#9aa5b7]" /><p className="mt-2 text-xs font-bold text-[#63708a]">Henüz bildirimin yok.</p><p className="mt-1 text-[11px] text-[#8792a6]">Yanıtlar ve etkinlik değişiklikleri burada görünür.</p></div>}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet>
            <SheetTrigger
              render={
                <Button variant="outline" size="icon" className="size-10 rounded-xl border-[#dfe5ef] bg-white shadow-none md:hidden" />
              }
            >
              <Menu className="size-4" />
              <span className="sr-only">Hızlı menüyü aç</span>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] p-6">
              <SheetHeader className="text-left">
                <SheetTitle>{viewer.systemRole === "ADMIN" ? "Yönetim kısayolları" : "Bugünün özeti"}</SheetTitle>
                <SheetDescription>{viewer.systemRole === "ADMIN" ? "Tüm kampüsleri güvenli biçimde yönet." : `${viewer.university?.name || "Kampüsüm"} · ${viewer.department}`}</SheetDescription>
              </SheetHeader>
              <div className="mt-6 rounded-2xl bg-[#13213c] p-4 text-white">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">{viewer.systemRole === "ADMIN" ? "Platform rolün" : "Kampüs alanın"}</p>
                <p className="mt-2 font-heading text-lg font-bold">{viewer.systemRole === "ADMIN" ? "Platform yöneticisi" : viewer.university?.name || "Kampüsüm"}</p>
                <p className="mt-1 text-sm text-white/60">{viewer.systemRole === "ADMIN" ? "Tüm Kampüsler" : viewer.department}</p>
              </div>
              <nav className="mt-4 grid gap-2" aria-label="Hızlı bağlantılar">
                {viewer.systemRole === "ADMIN" ? <>
                  <Link href="/yonetim/moderasyon" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Yönetim merkezini aç</Link>
                  <Link href="/akis" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Kampüs akışlarını incele</Link>
                </> : <>
                  <Link href="/ogrenciler" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Öğrencileri keşfet</Link>
                  <Link href="/baglantilar" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Bağlantılarım</Link>
                  <Link href="/mesajlar" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Mesajlarım</Link>
                  <Link href="/etkinlikler" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Etkinlikleri keşfet</Link>
                  <Link href="/topluluklar" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Toplulukları keşfet</Link>
                  <Link href="/kaynaklar" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Ders kaynaklarını aç</Link>
                </>}
                <Link href="/profil" className="rounded-xl border border-[#e1e6ee] bg-white px-4 py-3 text-xs font-extrabold text-[#33405a]">Profilime git</Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
