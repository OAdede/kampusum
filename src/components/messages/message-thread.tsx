"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle, LockKeyhole, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { ReportButton } from "@/components/moderation/report-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isNearScrollBottom } from "@/lib/message-scroll-core";
import type { ConversationSummary, DirectMessageItem } from "@/lib/social-types";

function messageTime(value: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(new Date(value));
}

export function MessageThread({ conversation, initialMessages, viewerId }: { conversation: ConversationSummary; initialMessages: DirectMessageItem[]; viewerId: string }) {
  const isAdminPreview = useAdminPreview();
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [olderCursor, setOlderCursor] = useState<string | null>(initialMessages.length >= 100 ? initialMessages[0]?.id || null : null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const messageListRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const didInitialScrollRef = useRef(false);
  const router = useRouter();
  const endpoint = `/api/conversations/${encodeURIComponent(conversation.id)}/messages`;
  const lastMessageId = messages.at(-1)?.id;

  useEffect(() => {
    const shouldScroll = !didInitialScrollRef.current || shouldAutoScrollRef.current;
    if (shouldScroll) {
      endRef.current?.scrollIntoView({
        behavior: didInitialScrollRef.current ? "smooth" : "auto",
        block: "end",
      });
    }
    didInitialScrollRef.current = true;
  }, [lastMessageId]);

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

    const markRead = async (signal?: AbortSignal) => {
      const response = await fetch(endpoint, { method: "PATCH", signal });
      if (response.ok) window.dispatchEvent(new Event("kampusum:messages-read"));
    };

    const refresh = async () => {
      if (!active) return;
      if (document.visibilityState === "hidden") {
        schedule(30_000);
        return;
      }
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        const payload = (await response.json()) as { data?: DirectMessageItem[] };
        if (!response.ok || !payload.data) throw new Error("Mesajlar yenilenemedi.");
        if (active) {
          setMessages((current) => {
            const next = new Map(current.map((message) => [message.id, message]));
            for (const message of payload.data!) next.set(message.id, message);
            return [...next.values()].sort((left, right) => left.createdAt.localeCompare(right.createdAt));
          });
        }
        if (payload.data.some((message) => message.senderId !== viewerId && !message.read)) {
          await markRead(controller.signal);
        }
        failures = 0;
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) failures += 1;
      } finally {
        schedule(Math.min(10_000 * 2 ** failures, 60_000));
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (timer) window.clearTimeout(timer);
      void refresh();
    };
    void markRead().catch(() => undefined);
    schedule(10_000);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      controller?.abort();
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [endpoint, isAdminPreview, viewerId]);

  const loadOlder = async () => {
    if (!olderCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const response = await fetch(`${endpoint}?before=${encodeURIComponent(olderCursor)}`, { cache: "no-store" });
      const payload = (await response.json()) as {
        error?: string;
        data?: DirectMessageItem[];
        nextCursor?: string | null;
      };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Eski mesajlar yüklenemedi.");
      setMessages((current) => {
        const known = new Set(current.map((message) => message.id));
        return [...payload.data!.filter((message) => !known.has(message.id)), ...current];
      });
      setOlderCursor(payload.nextCursor || null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Eski mesajlar yüklenemedi.");
    } finally {
      setLoadingOlder(false);
    }
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (isAdminPreview) return;
    const cleanBody = body.trim();
    if (!cleanBody || sending) return;
    setSending(true);
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: cleanBody }) });
      const payload = (await response.json()) as { error?: string; data?: DirectMessageItem };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Mesaj gönderilemedi.");
      shouldAutoScrollRef.current = true;
      setMessages((items) => [...items.filter((item) => item.id !== payload.data?.id), payload.data!]);
      setBody("");
      router.refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Mesaj gönderilemedi."); }
    finally { setSending(false); }
  };

  const remove = async (messageId: string) => {
    if (isAdminPreview) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/messages/${encodeURIComponent(messageId)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Mesaj silinemedi.");
      setMessages((items) => items.map((item) => item.id === messageId ? { ...item, body: "", deleted: true } : item));
      toast.success("Mesaj silindi");
      setPendingDeleteId(null);
      router.refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Mesaj silinemedi."); }
    finally { setDeleting(false); }
  };

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submit(); }
  };

  return (
    <section className="flex min-h-[60dvh] flex-col bg-white md:min-h-[620px]">
      <header className="flex items-center gap-3 border-b border-[#e6eaf1] px-4 py-3 sm:px-5">
        <Button nativeButton={false} render={<Link href="/mesajlar" />} variant="ghost" size="icon" className="rounded-xl md:hidden"><ArrowLeft className="size-4" /><span className="sr-only">Sohbet listesine dön</span></Button>
        <Avatar className="size-10 border border-[#dfe5ef]"><AvatarImage src={conversation.person.image || undefined} alt="" /><AvatarFallback className="bg-[#e8efff] text-[10px] font-extrabold text-[#2457d6]">{conversation.person.initials}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1"><Link href={`/ogrenciler/${encodeURIComponent(conversation.person.id)}`} className="block truncate text-sm font-extrabold text-[#24324d] hover:text-[#2457d6]">{conversation.person.name}</Link><p className="truncate text-[10px] font-semibold text-[#8792a6]">{conversation.person.department}</p></div>
        <span className="hidden items-center gap-1.5 rounded-lg bg-[#e5f6ee] px-2.5 py-1.5 text-[9px] font-extrabold text-[#257052] sm:flex"><LockKeyhole className="size-3" />Yalnızca bağlantılar</span>
      </header>
      <div
        ref={messageListRef}
        onScroll={() => {
          const element = messageListRef.current;
          if (element) shouldAutoScrollRef.current = isNearScrollBottom(element);
        }}
        className="flex-1 overflow-y-auto bg-[#f8fafe] px-3 py-5 sm:px-6"
        aria-live="polite"
      >
        <div className="mx-auto max-w-3xl space-y-3">
          {olderCursor && (
            <div className="pb-2 text-center">
              <Button type="button" variant="outline" size="sm" disabled={loadingOlder} onClick={() => void loadOlder()} className="rounded-xl bg-white text-[10px] font-extrabold">
                {loadingOlder && <LoaderCircle className="size-3.5 animate-spin" />}
                {loadingOlder ? "Yükleniyor…" : "Eski mesajları yükle"}
              </Button>
            </div>
          )}
          {messages.length === 0 && <div className="py-16 text-center"><p className="text-sm font-extrabold text-[#46536b]">{isAdminPreview ? "Bu konuşmada henüz mesaj yok" : "İlk mesajı sen gönder"}</p><p className="mt-1 text-xs text-[#8a95a7]">{isAdminPreview ? "Öğrenci önizlemesinde mesaj gönderilemez." : "Nazik ve kampüse faydalı bir sohbet başlat."}</p></div>}
          {messages.map((message) => {
            const own = message.senderId === viewerId;
            return <div key={message.id} className={`group flex ${own ? "justify-end" : "justify-start"}`}><div className={`max-w-[86%] sm:max-w-[72%] ${own ? "items-end" : "items-start"} flex flex-col`}>
              <div className={`rounded-2xl px-3.5 py-2.5 text-[13px] font-medium leading-5 ${message.deleted ? "border border-dashed border-[#cfd7e5] bg-transparent italic text-[#8792a6]" : own ? "rounded-br-md bg-[#2457d6] text-white" : "rounded-bl-md border border-[#e1e6ee] bg-white text-[#33405a] shadow-sm"}`}>{message.deleted ? "Bu mesaj kaldırıldı." : message.body}</div>
              <div className={`mt-1 flex items-center gap-1 ${own ? "flex-row-reverse" : ""}`}><span className="font-mono text-xs text-[#5b6882]">{messageTime(message.createdAt)}{own && !message.deleted ? (message.read ? " · okundu" : " · gönderildi") : ""}</span>{!isAdminPreview && !message.deleted && (own ? <Button type="button" variant="ghost" size="icon-sm" onClick={() => setPendingDeleteId(message.id)} className="text-[#a34d45] md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"><Trash2 className="size-3.5" /><span className="sr-only">Mesajı sil</span></Button> : <span className="md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100"><ReportButton subjectType="MESSAGE" subjectId={message.id} subjectLabel={message.body.slice(0, 70)} /></span>)}</div>
            </div></div>;
          })}
          <div ref={endRef} />
        </div>
      </div>
      <form onSubmit={(event) => void submit(event)} className="border-t border-[#e6eaf1] bg-white p-3 sm:p-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[18px] border border-[#d7deea] bg-[#f8fafe] p-2 focus-within:border-[#83a6ff] focus-within:ring-3 focus-within:ring-[#dfe9ff]">
          <Textarea disabled={isAdminPreview} value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={onComposerKeyDown} maxLength={1500} rows={1} placeholder={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : "Mesajını yaz…"} aria-label="Mesaj" className="max-h-32 min-h-10 resize-none border-0 bg-transparent px-2 py-2 shadow-none focus-visible:ring-0" />
          <Button type="submit" size="icon-lg" disabled={isAdminPreview || sending || !body.trim()} title={isAdminPreview ? "Öğrenci önizlemesinde mesaj gönderilemez" : undefined} className="size-10 rounded-xl bg-[#13213c] text-white hover:bg-[#2457d6]">{sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}<span className="sr-only">Mesajı gönder</span></Button>
        </div>
        <div className="mx-auto mt-1.5 flex max-w-3xl justify-between px-2 text-[9px] font-semibold text-[#9aa5b7]"><span>{isAdminPreview ? "Önizleme modu · değişiklik yapılamaz" : "Enter gönderir · Shift+Enter yeni satır"}</span><span>{body.length}/1500</span></div>
      </form>
      <Dialog open={Boolean(pendingDeleteId)} onOpenChange={(open) => !open && setPendingDeleteId(null)}>
        <DialogContent className="rounded-[24px] sm:max-w-[440px]"><DialogHeader><DialogTitle className="font-heading text-xl">Mesajı sil</DialogTitle><DialogDescription>Bu mesaj iki taraftan da kaldırılır ve geri alınamaz.</DialogDescription></DialogHeader><DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setPendingDeleteId(null)}>Vazgeç</Button><Button type="button" variant="destructive" disabled={deleting} onClick={() => pendingDeleteId && void remove(pendingDeleteId)}>{deleting ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}{deleting ? "Siliniyor…" : "Mesajı sil"}</Button></DialogFooter></DialogContent>
      </Dialog>
    </section>
  );
}
