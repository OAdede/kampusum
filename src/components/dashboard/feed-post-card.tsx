"use client";

import { useState } from "react";
import Image from "next/image";
import { Bookmark, Heart, LoaderCircle, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePersistentSet } from "@/hooks/use-persistent-set";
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
}

export function FeedPostCard({ post, compact = false, initialLikedPostIds = [], initialSavedPostIds = [], imagePriority = false }: FeedPostCardProps) {
  const { items: saved, toggle: toggleSaved } = usePersistentSet("kampusum-saved-posts", initialSavedPostIds);
  const { items: liked, toggle: toggleLiked } = usePersistentSet("kampusum-liked-posts", initialLikedPostIds);
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [likeCount, setLikeCount] = useState(post.likes);
  const [replyCount, setReplyCount] = useState(post.replies);
  const [pendingAction, setPendingAction] = useState<"like" | "save" | "reply" | null>(null);
  const isLiked = liked.has(post.id);
  const isSaved = saved.has(post.id);

  const save = async () => {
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
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    toast.success("Gönderi bağlantısı kopyalandı");
  };

  const sendReply = async () => {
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
      setReplyOpen(false);
      toast.success("Yanıtın eklendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yanıt eklenemedi.");
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <article id={post.id} className="scroll-mt-24 rounded-[22px] border border-[#dfe5ef] bg-white p-4 shadow-[0_10px_35px_rgba(38,55,88,.045)] sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar className="size-10 border border-[#dfe5ef]">
          <AvatarFallback className={`${toneClasses[post.tone]} text-[11px] font-extrabold`}>{post.initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="truncate text-[13px] font-extrabold text-[#13213c]">{post.author}</h2>
            {post.kind && <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[9px] font-extrabold">{post.kind}</Badge>}
          </div>
          <p className="mt-0.5 truncate text-[10px] font-semibold text-[#7b879c]">{post.role} · {post.time}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="-mr-2 size-8 rounded-lg text-[#8490a5]" />}>
            <MoreHorizontal className="size-4" /><span className="sr-only">Gönderi menüsü</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44 rounded-xl">
            <DropdownMenuItem onClick={() => void save()}>{isSaved ? "Kaydedilenlerden çıkar" : "Gönderiyi kaydet"}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => void share()}>Bağlantıyı kopyala</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <p className={`mt-4 font-medium leading-6 text-[#33405a] ${compact ? "text-[13px]" : "text-[14px]"}`}>{post.content}</p>

      {post.imageUrl && <Image src={post.imageUrl} alt="Paylaşıma eklenen görsel" width={960} height={540} unoptimized loading={imagePriority ? "eager" : "lazy"} className="mt-4 max-h-80 w-full rounded-2xl object-cover" />}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {post.tags.map((tag) => <span key={tag} className="rounded-md bg-[#f1f4f8] px-2 py-1 font-mono text-[9px] font-semibold text-[#63708a]">#{tag}</span>)}
      </div>

      <div className="mt-4 flex items-center border-t border-[#edf0f5] pt-3">
        <Button variant="ghost" size="sm" onClick={() => void changeLike()} disabled={pendingAction === "like"} className={`h-8 gap-1.5 rounded-lg px-2.5 text-xs ${isLiked ? "text-[#d84f45]" : "text-[#6e7b91]"}`}>
          {pendingAction === "like" ? <LoaderCircle className="size-4 animate-spin" /> : <Heart className={`size-4 ${isLiked ? "fill-current" : ""}`} />}
          {likeCount}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setReplyOpen((value) => !value)} className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-[#6e7b91]"><MessageCircle className="size-4" />{replyCount}</Button>
        <Button variant="ghost" size="sm" onClick={() => void share()} className="hidden h-8 gap-1.5 rounded-lg px-2.5 text-xs text-[#6e7b91] sm:flex"><Send className="size-4" />Paylaş</Button>
        <Button variant="ghost" size="icon" onClick={() => void save()} disabled={pendingAction === "save"} className={`ml-auto size-8 rounded-lg ${isSaved ? "text-[#2457d6]" : "text-[#6e7b91]"}`}>
          {pendingAction === "save" ? <LoaderCircle className="size-4 animate-spin" /> : <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} />}
          <span className="sr-only">Kaydet</span>
        </Button>
      </div>

      {replyOpen && (
        <div className="mt-3 flex gap-2 rounded-xl bg-[#f5f7fb] p-2">
          <input value={reply} onChange={(event) => setReply(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void sendReply(); }} className="min-w-0 flex-1 bg-transparent px-2 text-xs outline-none placeholder:text-[#929cad]" placeholder="Yanıtını yaz…" aria-label="Yanıt" />
          <Button size="sm" onClick={() => void sendReply()} disabled={!reply.trim() || pendingAction === "reply"} className="h-8 rounded-lg px-3 text-xs">{pendingAction === "reply" ? <LoaderCircle className="size-3.5 animate-spin" /> : "Gönder"}</Button>
        </div>
      )}
    </article>
  );
}
