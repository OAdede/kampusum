"use client";

import { memo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bookmark, CheckCircle2, Heart, LoaderCircle, MessageCircle, MoreHorizontal, Pencil, Send, Trash2, UserX } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePersistentSet } from "@/hooks/use-persistent-set";
import { copyTextToClipboard } from "@/lib/clipboard";
import { ReportButton } from "@/components/moderation/report-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { FeedPost } from "@/lib/mock-data";

const toneClasses = {
  blue: "bg-[#e8efff] text-[#2457d6]",
  mint: "bg-[#e5f6ee] text-[#2d8a62]",
  saffron: "bg-[#fff1c9] text-[#79590b]",
  coral: "bg-[#ffe9e5] text-[#c34c40]",
  violet: "bg-[#efecff] text-[#6555c7]",
};

interface FeedPostCardProps {
  post: FeedPost;
  compact?: boolean;
  initialLikedPostIds?: string[];
  initialSavedPostIds?: string[];
  imagePriority?: boolean;
  onAuthorBlocked?: (authorId: string) => void;
}

export const FeedPostCard = memo(function FeedPostCard({ post, compact = false, initialLikedPostIds = [], initialSavedPostIds = [], imagePriority = false, onAuthorBlocked }: FeedPostCardProps) {
  const isAdminPreview = useAdminPreview();
  const { items: saved, toggle: toggleSaved } = usePersistentSet("kampusum-saved-posts", initialSavedPostIds);
  const { items: liked, toggle: toggleLiked } = usePersistentSet("kampusum-liked-posts", initialLikedPostIds);
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [likeCount, setLikeCount] = useState(post.likes);
  const [replyCount, setReplyCount] = useState(post.replies);
  const [displayPost, setDisplayPost] = useState(post);
  const [removed, setRemoved] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"delete" | "block" | null>(null);
  const [editContent, setEditContent] = useState(post.content);
  const [editTags, setEditTags] = useState(post.tags.join(", "));
  const [replies, setReplies] = useState<Array<{ id: string; authorId?: string; content: string; author: string; department: string; image?: string | null; canManage?: boolean }>>([]);
  const [repliesLoaded, setRepliesLoaded] = useState(false);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [editingReply, setEditingReply] = useState<{ id: string; content: string } | null>(null);
  const [pendingAction, setPendingAction] = useState<"like" | "save" | "reply" | "manage" | null>(null);
  const isLiked = liked.has(post.id);
  const isSaved = saved.has(post.id);
  const authorHref = post.authorId ? (post.canManage ? "/profil" : `/ogrenciler/${encodeURIComponent(post.authorId)}`) : null;
  const hasPostMenuActions = !isAdminPreview && (post.canManage || Boolean(post.authorId));

  const loadReplies = async (force = false) => {
    if (repliesLoaded && !force) return;
    setRepliesLoading(true);
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}/replies`);
      const payload = (await response.json()) as { error?: string; data?: typeof replies };
      if (!response.ok) throw new Error(payload.error || "Yanıtlar yüklenemedi.");
      setReplies(payload.data || []);
      setRepliesLoaded(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yanıtlar yüklenemedi.");
    } finally {
      setRepliesLoading(false);
    }
  };

  const toggleReplies = () => {
    const nextOpen = !replyOpen;
    setReplyOpen(nextOpen);
    if (nextOpen) void loadReplies();
  };

  const save = async () => {
    if (isAdminPreview) return;
    const nextSaved = !isSaved;
    toggleSaved(post.id);
    setPendingAction("save");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}/bookmark`, {
        method: nextSaved ? "PUT" : "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Gönderi kaydedilemedi.");
      toast.success(nextSaved ? "Gönderi kaydedildi" : "Kaydedilenlerden çıkarıldı");
    } catch (error) {
      toggleSaved(post.id);
      toast.error(error instanceof Error ? error.message : "Gönderi kaydedilemedi.");
    } finally {
      setPendingAction(null);
    }
  };

  const changeLike = async () => {
    if (isAdminPreview) return;
    const nextLiked = !isLiked;
    toggleLiked(post.id);
    setLikeCount((count) => Math.max(0, count + (nextLiked ? 1 : -1)));
    setPendingAction("like");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}/like`, {
        method: nextLiked ? "PUT" : "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Beğeni güncellenemedi.");
    } catch (error) {
      toggleLiked(post.id);
      setLikeCount((count) => Math.max(0, count + (nextLiked ? -1 : 1)));
      toast.error(error instanceof Error ? error.message : "Beğeni güncellenemedi.");
    } finally {
      setPendingAction(null);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/akis#${post.id}`;
    if (await copyTextToClipboard(url)) {
      toast.success("Gönderi bağlantısı kopyalandı");
      return;
    }
    toast.error("Bağlantı kopyalanamadı. Adres çubuğundan elle kopyalayabilirsin.");
  };

  const sendReply = async () => {
    if (isAdminPreview) return;
    if (!reply.trim()) return;
    const content = reply.trim();
    setPendingAction("reply");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Yanıt eklenemedi.");
      setReplyCount((count) => count + 1);
      setReply("");
      await loadReplies(true);
      toast.success("Yanıtın eklendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yanıt eklenemedi.");
    } finally {
      setPendingAction(null);
    }
  };

  const updatePost = async () => {
    const content = editContent.trim();
    if (content.length < 3) return;
    setPendingAction("manage");
    try {
      const tags = editTags.split(/[,\s]+/).map((tag) => tag.replace(/^#/, "").trim()).filter(Boolean).slice(0, 6);
      const type = displayPost.kind === "Soru" ? "QUESTION" : displayPost.kind === "Kaynak" ? "RESOURCE" : "UPDATE";
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, type, imageUrl: displayPost.imageUrl, tags }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Gönderi güncellenemedi.");
      setDisplayPost((current) => ({ ...current, content, tags }));
      setEditOpen(false);
      toast.success("Gönderi güncellendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gönderi güncellenemedi.");
    } finally {
      setPendingAction(null);
    }
  };

  const runConfirmedAction = async () => {
    if (!confirmAction) return;
    setPendingAction("manage");
    try {
      const isDelete = confirmAction === "delete";
      const endpoint = isDelete
        ? `/api/posts/${encodeURIComponent(post.id)}`
        : `/api/users/${encodeURIComponent(post.authorId || "")}/block`;
      const response = await fetch(endpoint, { method: isDelete ? "DELETE" : "PUT" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || (isDelete ? "Gönderi kaldırılamadı." : "Kullanıcı engellenemedi."));
      setRemoved(true);
      if (!isDelete && post.authorId) onAuthorBlocked?.(post.authorId);
      setConfirmAction(null);
      toast.success(isDelete ? "Gönderi kaldırıldı" : `${post.author} engellendi`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "İşlem tamamlanamadı.");
    } finally {
      setPendingAction(null);
    }
  };

  const deleteReply = async (replyId: string) => {
    setPendingAction("manage");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}/replies/${encodeURIComponent(replyId)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Yanıt kaldırılamadı.");
      setReplies((current) => current.filter((item) => item.id !== replyId));
      setReplyCount((count) => Math.max(0, count - 1));
      toast.success("Yanıt kaldırıldı");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yanıt kaldırılamadı.");
    } finally {
      setPendingAction(null);
    }
  };

  const updateReply = async () => {
    if (!editingReply || !editingReply.content.trim()) return;
    setPendingAction("manage");
    try {
      const response = await fetch(`/api/posts/${encodeURIComponent(post.id)}/replies/${encodeURIComponent(editingReply.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editingReply.content.trim() }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Yanıt güncellenemedi.");
      setReplies((current) => current.map((item) => item.id === editingReply.id ? { ...item, content: editingReply.content.trim() } : item));
      setEditingReply(null);
      toast.success("Yanıt güncellendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yanıt güncellenemedi.");
    } finally {
      setPendingAction(null);
    }
  };

  if (removed) return null;

  return (
    <>
    <article id={post.id} className="scroll-mt-24 rounded-[22px] border border-[#dfe5ef] bg-white p-4 shadow-[0_10px_35px_rgba(38,55,88,.045)] sm:p-5">
      <header className="flex items-start gap-3">
        {authorHref ? <Link href={authorHref} aria-label={`${post.author} profilini aç`} className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"><Avatar className="size-10 border border-[#dfe5ef]"><AvatarFallback className={`${toneClasses[post.tone]} text-[11px] font-extrabold`}>{post.initials}</AvatarFallback></Avatar></Link> : <Avatar className="size-10 border border-[#dfe5ef]"><AvatarFallback className={`${toneClasses[post.tone]} text-[11px] font-extrabold`}>{post.initials}</AvatarFallback></Avatar>}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {authorHref ? <Link href={authorHref} className="truncate rounded text-[13px] font-extrabold text-[#13213c] hover:text-[#2457d6] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]">{post.author}</Link> : <h2 className="truncate text-[13px] font-extrabold text-[#13213c]">{post.author}</h2>}
            {displayPost.kind && <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[10px] font-extrabold">{displayPost.kind}</Badge>}
            {post.membershipStatus !== "SELF_DECLARED" && <span title={post.membershipStatus === "ACADEMIC_EMAIL_VERIFIED" ? "Akademik e-posta doğrulandı" : "Kampüs üyeliği kurum tarafından doğrulandı"}><CheckCircle2 className="size-4 fill-[#2457d6] text-white" /><span className="sr-only">{post.membershipStatus === "ACADEMIC_EMAIL_VERIFIED" ? "Akademik e-posta doğrulandı" : "Kampüs üyeliği doğrulandı"}</span></span>}
          </div>
          <p className="mt-0.5 truncate text-[10px] font-semibold text-[#7b879c]">{post.role} · {post.time}</p>
        </div>
        <DropdownMenu>
          {/* On >=sm the only always-present item ("Bağlantıyı kopyala") is
              hidden because the action bar already shows a Paylaş button, so the
              trigger itself has to disappear when no management action applies —
              otherwise the menu opens empty. */}
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className={`-mr-2 size-8 rounded-lg text-[#8490a5] ${hasPostMenuActions ? "" : "sm:hidden"}`} />}>
            <MoreHorizontal className="size-4" /><span className="sr-only">Gönderi menüsü</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44 rounded-xl">
            <DropdownMenuItem onClick={() => void share()} className="sm:hidden">
              Bağlantıyı kopyala
            </DropdownMenuItem>
            {!isAdminPreview && post.canManage && <DropdownMenuItem onClick={() => setEditOpen(true)}><Pencil className="size-4" />Gönderiyi düzenle</DropdownMenuItem>}
            {!isAdminPreview && post.canManage && <DropdownMenuItem onClick={() => setConfirmAction("delete")} className="text-[#a33f37]"><Trash2 className="size-4" />Gönderiyi kaldır</DropdownMenuItem>}
            {!isAdminPreview && !post.canManage && post.authorId && <DropdownMenuItem onClick={() => setConfirmAction("block")} className="text-[#a33f37]"><UserX className="size-4" />Kullanıcıyı engelle</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <p className={`mt-4 font-medium leading-6 text-[#33405a] ${compact ? "text-[13px]" : "text-[14px]"}`}>{displayPost.content}</p>

      {displayPost.imageUrl && <Image src={displayPost.imageUrl} alt="Paylaşıma eklenen görsel" width={960} height={540} unoptimized loading={imagePriority ? "eager" : "lazy"} className="mt-4 max-h-80 w-full rounded-2xl object-cover" />}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {displayPost.tags.map((tag) => <span key={tag} className="rounded-md bg-[#f1f4f8] px-2 py-1 font-mono text-[10px] font-semibold text-[#63708a]">#{tag}</span>)}
      </div>

      <div className="mt-4 flex items-center border-t border-[#edf0f5] pt-3">
        <Button variant="ghost" size="sm" title={isAdminPreview ? "Öğrenci önizlemesinde beğeni değiştirilemez" : undefined} aria-label={isLiked ? "Beğeniyi kaldır" : "Gönderiyi beğen"} aria-pressed={isLiked} onClick={() => void changeLike()} disabled={isAdminPreview || pendingAction === "like"} className={`h-8 gap-1.5 rounded-lg px-2.5 text-xs ${isLiked ? "text-[#d84f45]" : "text-[#6e7b91]"}`}>
          {pendingAction === "like" ? <LoaderCircle className="size-4 animate-spin" /> : <Heart className={`size-4 ${isLiked ? "fill-current" : ""}`} />}
          {likeCount}
        </Button>
        <Button variant="ghost" size="sm" aria-label={replyOpen ? "Yanıtları kapat" : "Yanıtları aç"} aria-expanded={replyOpen} onClick={toggleReplies} className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-[#6e7b91]"><MessageCircle className="size-4" />{replyCount}</Button>
        <Button variant="ghost" size="sm" onClick={() => void share()} className="hidden h-8 gap-1.5 rounded-lg px-2.5 text-xs text-[#6e7b91] sm:flex"><Send className="size-4" />Paylaş</Button>
        {!isAdminPreview && !post.canManage && <div className="ml-auto"><ReportButton subjectType="POST" subjectId={post.id} subjectLabel={displayPost.content.slice(0, 80)} /></div>}
        <Button variant="ghost" size="icon" title={isAdminPreview ? "Öğrenci önizlemesinde kayıt değiştirilemez" : undefined} aria-pressed={isSaved} onClick={() => void save()} disabled={isAdminPreview || pendingAction === "save"} className={`size-8 rounded-lg ${isSaved ? "text-[#2457d6]" : "text-[#6e7b91]"}`}>
          {pendingAction === "save" ? <LoaderCircle className="size-4 animate-spin" /> : <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} />}
          <span className="sr-only">{isSaved ? "Kaydedilenlerden çıkar" : "Kaydet"}</span>
        </Button>
      </div>

      {replyOpen && (
        <div className="mt-3 space-y-2 rounded-xl bg-[#f5f7fb] p-2">
          {repliesLoading && <div className="flex items-center justify-center gap-2 py-4 text-[10px] font-bold text-[#7b879c]"><LoaderCircle className="size-3.5 animate-spin" />Yanıtlar yükleniyor</div>}
          {!repliesLoading && replies.map((item) => { const replyAuthorHref = item.authorId ? (item.canManage ? "/profil" : `/ogrenciler/${encodeURIComponent(item.authorId)}`) : null; return <div key={item.id} className="flex gap-2 rounded-lg bg-white p-2.5"><Avatar className="size-7">{item.image && <AvatarImage src={item.image} alt="" />}<AvatarFallback className="bg-[#e8efff] text-[9px] font-bold text-[#2457d6]">{item.author.split(" ").slice(0, 2).map((part) => part[0]).join("")}</AvatarFallback></Avatar><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><p className="text-[11px] font-extrabold text-[#33405a]">{replyAuthorHref ? <Link href={replyAuthorHref} className="hover:text-[#2457d6] hover:underline">{item.author}</Link> : item.author} <span className="font-semibold text-[#9aa5b7]">· {item.department}</span></p><div className="flex shrink-0 items-center">{!isAdminPreview && !item.canManage && <ReportButton subjectType="REPLY" subjectId={item.id} subjectLabel={item.content.slice(0, 80)} />}{!isAdminPreview && item.canManage && <><Button type="button" variant="ghost" size="icon-sm" disabled={pendingAction === "manage"} onClick={() => setEditingReply({ id: item.id, content: item.content })} className="size-7 text-[#63708a]"><Pencil className="size-3.5" /><span className="sr-only">Yanıtı düzenle</span></Button><Button type="button" variant="ghost" size="icon-sm" disabled={pendingAction === "manage"} onClick={() => void deleteReply(item.id)} className="size-7 text-[#a34d45]"><Trash2 className="size-3.5" /><span className="sr-only">Yanıtı kaldır</span></Button></>}</div></div><p className="mt-1 text-[12px] font-medium leading-5 text-[#536078]">{item.content}</p></div></div>; })}
          {!repliesLoading && repliesLoaded && replies.length === 0 && <p className="py-3 text-center text-[10px] font-semibold text-[#8a95a7]">Henüz yanıt yok. İlk yanıtı sen yazabilirsin.</p>}
          <div className="flex gap-2 border-t border-[#e5eaf2] pt-2">
            <input value={reply} disabled={isAdminPreview} onChange={(event) => setReply(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void sendReply(); }} className="min-w-0 flex-1 bg-transparent px-2 text-xs outline-none placeholder:text-[#929cad] disabled:cursor-not-allowed" placeholder={isAdminPreview ? "Önizlemede yanıt gönderilemez" : "Yanıtını yaz…"} aria-label="Yanıt" />
            <Button size="sm" title={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : undefined} onClick={() => void sendReply()} disabled={isAdminPreview || !reply.trim() || pendingAction === "reply"} className="h-8 rounded-lg px-3 text-xs">{pendingAction === "reply" ? <LoaderCircle className="size-3.5 animate-spin" /> : isAdminPreview ? "Salt okunur" : "Gönder"}</Button>
          </div>
        </div>
      )}
    </article>

    <Dialog open={editOpen} onOpenChange={setEditOpen}>
      <DialogContent className="rounded-[24px] sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Gönderiyi düzenle</DialogTitle>
          <DialogDescription>İçeriğini ve etiketlerini güncelle. Değişiklik gönderi sahibine ait olarak kalır.</DialogDescription>
        </DialogHeader>
        <div className="mt-5 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor={`post-content-${post.id}`}>Gönderi</Label>
            <Textarea id={`post-content-${post.id}`} value={editContent} onChange={(event) => setEditContent(event.target.value)} maxLength={2000} className="min-h-36 resize-none" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`post-tags-${post.id}`}>Etiketler</Label>
            <Input id={`post-tags-${post.id}`} value={editTags} onChange={(event) => setEditTags(event.target.value)} placeholder="staj, bil-312" />
          </div>
        </div>
        <DialogFooter className="mt-6">
          <Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>Vazgeç</Button>
          <Button type="button" disabled={pendingAction === "manage" || editContent.trim().length < 3} onClick={() => void updatePost()}>
            {pendingAction === "manage" ? <LoaderCircle className="size-4 animate-spin" /> : <Pencil className="size-4" />}
            {pendingAction === "manage" ? "Kaydediliyor…" : "Değişiklikleri kaydet"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(confirmAction)} onOpenChange={(open) => !open && setConfirmAction(null)}>
      <DialogContent className="rounded-[24px] sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{confirmAction === "delete" ? "Gönderiyi kaldır" : "Kullanıcıyı engelle"}</DialogTitle>
          <DialogDescription>
            {confirmAction === "delete"
              ? "Gönderi kampüs akışından kaldırılır. Bu işlem mevcut beğeni ve yanıtları da görünmez hale getirir."
              : `${post.author} tarafından paylaşılan içerikler artık akışında görünmez ve birbirinizle etkileşim kuramazsınız.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-6">
          <Button type="button" variant="ghost" onClick={() => setConfirmAction(null)}>Vazgeç</Button>
          <Button type="button" variant="destructive" disabled={pendingAction === "manage"} onClick={() => void runConfirmedAction()}>
            {pendingAction === "manage" ? <LoaderCircle className="size-4 animate-spin" /> : confirmAction === "delete" ? <Trash2 className="size-4" /> : <UserX className="size-4" />}
            {pendingAction === "manage" ? "İşleniyor…" : confirmAction === "delete" ? "Gönderiyi kaldır" : "Kullanıcıyı engelle"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(editingReply)} onOpenChange={(open) => !open && setEditingReply(null)}>
      <DialogContent className="rounded-[24px] sm:max-w-[500px]">
        <DialogHeader><DialogTitle className="font-heading text-xl">Yanıtı düzenle</DialogTitle><DialogDescription>Yanıtındaki yazım veya bilgi hatalarını düzeltebilirsin.</DialogDescription></DialogHeader>
        <div className="mt-5 grid gap-2"><Label htmlFor={`reply-edit-${post.id}`}>Yanıt</Label><Textarea id={`reply-edit-${post.id}`} value={editingReply?.content || ""} onChange={(event) => setEditingReply((current) => current ? { ...current, content: event.target.value } : null)} maxLength={600} className="min-h-28 resize-none" /></div>
        <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setEditingReply(null)}>Vazgeç</Button><Button type="button" disabled={pendingAction === "manage" || !editingReply?.content.trim()} onClick={() => void updateReply()}>{pendingAction === "manage" ? <LoaderCircle className="size-4 animate-spin" /> : <Pencil className="size-4" />}{pendingAction === "manage" ? "Kaydediliyor…" : "Yanıtı kaydet"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
});
