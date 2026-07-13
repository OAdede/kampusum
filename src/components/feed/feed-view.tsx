"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { FeedPostCard } from "@/components/dashboard/feed-post-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useResourceUpload } from "@/hooks/use-resource-upload";
import type { FeedPost, Viewer } from "@/lib/mock-data";

interface FeedViewProps {
  viewer: Viewer;
  initialPosts: FeedPost[];
  initialLikedPostIds: string[];
  initialSavedPostIds: string[];
}

export function FeedView({ viewer, initialPosts, initialLikedPostIds, initialSavedPostIds }: FeedViewProps) {
  const [posts, setPosts] = useState(initialPosts);
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const { upload, isUploading } = useResourceUpload();

  const publish = async () => {
    const trimmed = content.trim();
    if (trimmed.length < 3) {
      toast.error("Paylaşımın biraz daha açıklayıcı olmalı.");
      return;
    }

    setIsPublishing(true);
    try {
      const uploaded = imageFile ? await upload(imageFile) : null;
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          type: "UPDATE",
          imageUrl: uploaded?.fileUrl,
          tags: [],
        }),
      });
      const payload = (await response.json()) as { error?: string; data?: Partial<FeedPost> & { id?: string } };
      if (!response.ok) throw new Error(payload.error || "Paylaşım kaydedilemedi.");

      const post: FeedPost = payload.data?.author
        ? (payload.data as FeedPost)
        : {
            id: payload.data?.id || `local-${crypto.randomUUID()}`,
            author: viewer.name,
            initials: viewer.initials,
            role: `${viewer.department} · ${viewer.year}`,
            time: "Şimdi",
            content: trimmed,
            tags: [],
            likes: 0,
            replies: 0,
            tone: "blue",
            imageUrl: uploaded?.fileUrl,
          };

      setPosts((current) => [post, ...current]);
      setContent("");
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      toast.success("Paylaşımın kampüs akışına eklendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Paylaşım kaydedilemedi.");
    } finally {
      setIsPublishing(false);
    }
  };

  const insertLink = () => {
    setContent((current) => `${current}${current && !current.endsWith(" ") ? " " : ""}https://`);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  return (
    <div className="mx-auto grid max-w-[1120px] gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-4">
        <section className="rounded-[22px] border border-[#dfe5ef] bg-white p-4 sm:p-5">
          <div className="flex gap-3">
            <Avatar className="size-10"><AvatarFallback className="bg-[#2457d6] text-xs font-bold text-white">{viewer.initials}</AvatarFallback></Avatar>
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Kampüsle ne paylaşmak istersin?"
              className="min-h-20 resize-none rounded-xl border-0 bg-[#f4f6fa] px-4 py-3 text-[13px] shadow-none focus-visible:ring-1"
            />
          </div>
          {imageFile && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#eef5ff] px-3 py-2 text-[11px] font-bold text-[#33405a]">
              <span className="truncate">{imageFile.name}</span>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => setImageFile(null)} className="size-7 rounded-lg"><X className="size-3.5" /><span className="sr-only">Görseli kaldır</span></Button>
            </div>
          )}
          <div className="mt-3 flex items-center gap-1 border-t border-[#edf0f5] pt-3">
            <Button type="button" variant="ghost" size="sm" onClick={() => imageInputRef.current?.click()} className="h-8 gap-1.5 rounded-lg text-[11px] text-[#63708a]"><ImagePlus className="size-4 text-[#2d8a62]" />Görsel</Button>
            <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => setImageFile(event.target.files?.[0] || null)} />
            <Button type="button" variant="ghost" size="sm" onClick={insertLink} className="h-8 gap-1.5 rounded-lg text-[11px] text-[#63708a]"><Link2 className="size-4 text-[#2457d6]" />Bağlantı</Button>
            <Button size="sm" onClick={() => void publish()} disabled={!content.trim() || isPublishing || isUploading} className="ml-auto h-8 gap-1.5 rounded-lg px-3 text-[11px] font-extrabold"><Send className="size-3.5" />{isPublishing || isUploading ? "Paylaşılıyor…" : "Paylaş"}</Button>
          </div>
        </section>

        {posts.map((post, index) => <FeedPostCard key={post.id} post={post} imagePriority={index === 0} initialLikedPostIds={initialLikedPostIds} initialSavedPostIds={initialSavedPostIds} />)}
      </div>

      <aside className="hidden space-y-4 lg:block">
        <section className="rounded-[22px] bg-[#13213c] p-5 text-white">
          <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-[#f5b942]"><Sparkles className="size-4" /></span>
          <h2 className="mt-4 font-heading text-lg font-bold tracking-[-0.03em]">Akışını iyi tut.</h2>
          <p className="mt-2 text-xs font-medium leading-5 text-white/55">Ders kodu ve konu etiketi eklenen paylaşımlar ilgili öğrencilere daha hızlı ulaşır.</p>
        </section>
        <section className="rounded-[22px] border border-[#dfe5ef] bg-white p-5">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Gündemde</p>
          <div className="mt-4 space-y-3">
            {["#staj", "#BIL-312", "#davraz", "#final-haftası"].map((tag, index) => (
              <div key={tag} className="flex items-center justify-between border-b border-[#edf0f5] pb-3 last:border-0 last:pb-0"><span className="text-xs font-extrabold text-[#33405a]">{tag}</span><span className="font-mono text-[9px] text-[#8a95a7]">{84 - index * 13} gönderi</span></div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}
