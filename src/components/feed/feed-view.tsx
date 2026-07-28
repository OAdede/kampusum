"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Hash, ImagePlus, Link2, LoaderCircle, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { FeedPostCard } from "@/components/dashboard/feed-post-card";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useResourceUpload } from "@/hooks/use-resource-upload";
import { removePostsByAuthor } from "@/lib/feed-state";
import type { FeedPost, Viewer } from "@/lib/mock-data";
import { useConsumedOpenFlag } from "@/hooks/use-consumed-open-flag";

interface FeedViewProps {
  viewer: Viewer;
  initialPosts: FeedPost[];
  initialLikedPostIds: string[];
  initialSavedPostIds: string[];
  initialNextCursor: string | null;
  initialCompose?: boolean;
}

export function FeedView({ viewer, initialPosts, initialLikedPostIds, initialSavedPostIds, initialNextCursor, initialCompose = false }: FeedViewProps) {
  const [posts, setPosts] = useState(initialPosts);
  const [likedPostIds, setLikedPostIds] = useState(initialLikedPostIds);
  const [savedPostIds, setSavedPostIds] = useState(initialSavedPostIds);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "LOCAL" | "GLOBAL">("ALL");
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [postType, setPostType] = useState<"UPDATE" | "QUESTION" | "RESOURCE">("UPDATE");
  const [tagText, setTagText] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const { upload, isUploading } = useResourceUpload();
  const isAdminPreview = useAdminPreview();

  useEffect(() => {
    if (initialCompose && !isAdminPreview) textareaRef.current?.focus();
  }, [initialCompose, isAdminPreview]);
  useConsumedOpenFlag("yeni", initialCompose);

  const trendingTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [posts]);

  const shownPosts = useMemo(
    () => posts.filter((post) => scopeFilter === "ALL" || (post.scope || "LOCAL") === scopeFilter),
    [posts, scopeFilter],
  );
  const handleAuthorBlocked = useCallback((authorId: string) => {
    setPosts((current) => removePostsByAuthor(current, authorId));
  }, []);

  const publish = async () => {
    if (isAdminPreview) return;
    const trimmed = content.trim();
    if (trimmed.length < 3) {
      toast.error("Paylaşımın biraz daha açıklayıcı olmalı.");
      return;
    }

    setIsPublishing(true);
    try {
      const tags = tagText.split(/[,\s]+/).map((tag) => tag.replace(/^#/, "").trim()).filter(Boolean).slice(0, 6);
      const uploaded = imageFile ? await upload(imageFile, "POST_IMAGE") : null;
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          type: postType,
          imageUrl: uploaded?.fileUrl,
          storedObjectId: uploaded?.storedObjectId,
          tags,
        }),
      });
      const payload = (await response.json()) as { error?: string; data?: Partial<FeedPost> & { id?: string } };
      if (!response.ok) throw new Error(payload.error || "Paylaşım kaydedilemedi.");

      const post: FeedPost = payload.data?.author
        ? (payload.data as FeedPost)
        : {
            id: payload.data?.id || `local-${crypto.randomUUID()}`,
            authorId: viewer.id,
            author: viewer.name,
            initials: viewer.initials,
            role: `${viewer.department} · ${viewer.year}`,
            time: "Şimdi",
            content: trimmed,
            tags,
            likes: 0,
            replies: 0,
            tone: postType === "QUESTION" ? "saffron" : postType === "RESOURCE" ? "mint" : "blue",
            kind: postType === "QUESTION" ? "Soru" : postType === "RESOURCE" ? "Kaynak" : undefined,
            imageUrl: uploaded?.fileUrl,
            canManage: true,
            membershipStatus: viewer.campusMembershipStatus,
            scope: "LOCAL",
          };

      setPosts((current) => [post, ...current]);
      setContent("");
      setPostType("UPDATE");
      setTagText("");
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
    // Put the caret after the inserted prefix so the next keystroke continues
    // the URL instead of landing wherever the textarea was last focused.
    window.setTimeout(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      textarea.focus();
      const end = textarea.value.length;
      textarea.setSelectionRange(end, end);
    }, 0);
  };

  const loadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const response = await fetch(`/api/feed?cursor=${encodeURIComponent(nextCursor)}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        error?: string;
        data?: {
          posts: FeedPost[];
          likedPostIds: string[];
          savedPostIds: string[];
          nextCursor: string | null;
        };
      };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Akışın devamı yüklenemedi.");
      setPosts((current) => {
        const known = new Set(current.map((post) => post.id));
        return [...current, ...payload.data!.posts.filter((post) => !known.has(post.id))];
      });
      setLikedPostIds((current) => [...new Set([...current, ...payload.data!.likedPostIds])]);
      setSavedPostIds((current) => [...new Set([...current, ...payload.data!.savedPostIds])]);
      setNextCursor(payload.data.nextCursor);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Akışın devamı yüklenemedi.");
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-[1120px] gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-4">
        <section className="rounded-[22px] border border-[#dfe5ef] bg-white p-4 sm:p-5">
          <div className="flex gap-3">
            <Avatar className="size-10">{viewer.image && <AvatarImage src={viewer.image} alt="" />}<AvatarFallback className="bg-[#2457d6] text-xs font-bold text-white">{viewer.initials}</AvatarFallback></Avatar>
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={isAdminPreview ? "Öğrencilerin paylaşım alanı burada görünür." : "Kampüsle ne paylaşmak istersin?"}
              disabled={isAdminPreview}
              className="min-h-20 resize-none rounded-xl border-0 bg-[#f4f6fa] px-4 py-3 text-[13px] shadow-none focus-visible:ring-1"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 pl-0 sm:pl-[52px]">
            {[{ value: "UPDATE", label: "Paylaşım" }, { value: "QUESTION", label: "Soru" }, { value: "RESOURCE", label: "Kaynak önerisi" }].map((option) => (
              <button key={option.value} type="button" disabled={isAdminPreview} onClick={() => setPostType(option.value as typeof postType)} className={`rounded-lg px-2.5 py-1 text-[9px] font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${postType === option.value ? "bg-[#13213c] text-white" : "bg-[#f1f4f8] text-[#63708a] hover:bg-[#e7ebf2]"}`}>{option.label}</button>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 pl-0 text-[#7b879c] sm:pl-[52px]"><Hash className="size-3.5" /><span className="sr-only">Etiketler</span><input value={tagText} disabled={isAdminPreview} onChange={(event) => setTagText(event.target.value)} maxLength={180} placeholder={isAdminPreview ? "Salt okunur öğrenci önizlemesi" : "Etiketler: staj, bil-312"} className="min-w-0 flex-1 bg-transparent text-[10px] font-semibold outline-none placeholder:text-[#9aa5b7] disabled:cursor-not-allowed" /></label>
          {imageFile && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[#eef5ff] px-3 py-2 text-[11px] font-bold text-[#33405a]">
              <span className="truncate">{imageFile.name}</span>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => setImageFile(null)} className="size-7 rounded-lg"><X className="size-3.5" /><span className="sr-only">Görseli kaldır</span></Button>
            </div>
          )}
          <div className="mt-3 flex items-center gap-1 border-t border-[#edf0f5] pt-3">
            <Button type="button" variant="ghost" size="sm" disabled={isAdminPreview} onClick={() => imageInputRef.current?.click()} className="h-8 gap-1.5 rounded-lg text-[11px] text-[#63708a]"><ImagePlus className="size-4 text-[#2d8a62]" />Görsel</Button>
            <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => setImageFile(event.target.files?.[0] || null)} />
            <Button type="button" variant="ghost" size="sm" disabled={isAdminPreview} onClick={insertLink} className="h-8 gap-1.5 rounded-lg text-[11px] text-[#63708a]"><Link2 className="size-4 text-[#2457d6]" />Bağlantı</Button>
            <Button size="sm" title={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : undefined} onClick={() => void publish()} disabled={isAdminPreview || !content.trim() || isPublishing || isUploading} className="ml-auto h-8 gap-1.5 rounded-lg px-3 text-[11px] font-extrabold"><Send className="size-3.5" />{isAdminPreview ? "Salt okunur" : isPublishing || isUploading ? "Paylaşılıyor…" : "Paylaş"}</Button>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-[#dfe5ef] bg-white p-2" aria-label="Akış kapsamı">
          {([
            { value: "ALL", label: "Tümü" },
            { value: "LOCAL", label: "Kampüsüm" },
            { value: "GLOBAL", label: "Tüm Kampüsler" },
          ] as const).map((option) => (
            <button key={option.value} type="button" onClick={() => setScopeFilter(option.value)} aria-pressed={scopeFilter === option.value} className={`rounded-xl px-3.5 py-2 text-[11px] font-extrabold transition-colors ${scopeFilter === option.value ? "bg-[#13213c] text-white" : "text-[#63708a] hover:bg-[#f1f4f8]"}`}>
              {option.label}
            </button>
          ))}
        </div>

        {shownPosts.map((post, index) => <FeedPostCard key={post.id} post={post} imagePriority={index === 0} initialLikedPostIds={likedPostIds} initialSavedPostIds={savedPostIds} onAuthorBlocked={handleAuthorBlocked} />)}
        {nextCursor && (
          <Button type="button" variant="outline" onClick={() => void loadMore()} disabled={isLoadingMore} className="w-full rounded-xl border-[#d7deea] bg-white py-5 text-xs font-extrabold">
            {isLoadingMore && <LoaderCircle className="size-4 animate-spin" />}
            {isLoadingMore ? "Yükleniyor…" : "Daha fazla gönderi yükle"}
          </Button>
        )}
        {shownPosts.length === 0 && <section className="rounded-[22px] border border-dashed border-[#cfd7e4] bg-white/60 px-6 py-14 text-center"><Sparkles className="mx-auto size-8 text-[#9aa5b7]" /><h2 className="mt-3 font-heading text-lg font-bold text-[#33405a]">{scopeFilter === "GLOBAL" ? "Henüz kampüsler arası paylaşım yok" : "Kampüs akışı henüz boş"}</h2><p className="mx-auto mt-2 max-w-sm text-xs font-medium leading-5 text-[#7b879c]">{scopeFilter === "GLOBAL" ? "Kariyer, staj ve ortak rehberler yayınlandığında burada görünür." : isAdminPreview ? "Öğrenciler paylaşım yaptığında içerikler burada görünür." : "Bir soru sorarak, duyuru paylaşarak veya yararlı bir kaynak önererek ilk katkıyı sen yapabilirsin."}</p>{scopeFilter !== "GLOBAL" && !isAdminPreview && <Button type="button" onClick={() => textareaRef.current?.focus()} className="mt-4 rounded-xl text-xs font-extrabold"><MessageCircle className="size-4" />İlk paylaşımı yaz</Button>}</section>}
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
            {trendingTags.map(([tag, count]) => (
              <div key={tag} className="flex items-center justify-between border-b border-[#edf0f5] pb-3 last:border-0 last:pb-0"><span className="text-xs font-extrabold text-[#33405a]">#{tag}</span><span className="font-mono text-[9px] text-[#8a95a7]">{count} gönderi</span></div>
            ))}
            {trendingTags.length === 0 && <p className="text-[11px] font-semibold leading-5 text-[#8792a6]">Etiketli paylaşımlar geldikçe kampüs gündemi burada oluşacak.</p>}
          </div>
        </section>
      </aside>
    </div>
  );
}
