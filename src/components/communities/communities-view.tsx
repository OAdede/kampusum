"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Check, LoaderCircle, Search, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Input } from "@/components/ui/input";
import { usePersistentSet } from "@/hooks/use-persistent-set";
import type { Community } from "@/lib/mock-data";
import { ReportButton } from "@/components/moderation/report-button";
import { ManageCommunityActions } from "@/components/communities/manage-community-actions";

const accentClasses = {
  blue: "bg-[#e8efff] text-[#2457d6]",
  mint: "bg-[#e5f6ee] text-[#2d8a62]",
  saffron: "bg-[#fff1c9] text-[#79590b]",
  coral: "bg-[#ffe9e5] text-[#c34c40]",
  violet: "bg-[#efecff] text-[#6555c7]",
};

interface CommunitiesViewProps {
  communities: Community[];
  initialJoinedIds: string[];
  initialNextCursor: string | null;
}

export function CommunitiesView({ communities: initialCommunities, initialJoinedIds, initialNextCursor }: CommunitiesViewProps) {
  const [communities, setCommunities] = useState(initialCommunities);
  const [joinedIds, setJoinedIds] = useState(initialJoinedIds);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [query, setQuery] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const { items: joined, toggle } = usePersistentSet("kampusum-communities", joinedIds);
  const isAdminPreview = useAdminPreview();
  // Keep the search field responsive; defer the grid re-filter behind typing.
  const deferredQuery = useDeferredValue(query);
  const shown = useMemo(() => {
    const normalized = deferredQuery.toLocaleLowerCase("tr-TR");
    return communities.filter((community) => `${community.name} ${community.category}`.toLocaleLowerCase("tr-TR").includes(normalized));
  }, [communities, deferredQuery]);

  const changeMembership = async (id: string, name: string) => {
    if (isAdminPreview) return;
    const isJoined = joined.has(id);
    toggle(id);
    setPendingId(id);
    try {
      const response = await fetch(`/api/communities/${encodeURIComponent(id)}/membership`, {
        method: isJoined ? "DELETE" : "PUT",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Topluluk üyeliği güncellenemedi.");
      toast.success(isJoined ? `${name} topluluğundan ayrıldın` : `${name} topluluğuna katıldın`);
    } catch (error) {
      toggle(id);
      toast.error(error instanceof Error ? error.message : "Topluluk üyeliği güncellenemedi.");
    } finally {
      setPendingId(null);
    }
  };

  const loadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const response = await fetch(`/api/communities?cursor=${encodeURIComponent(nextCursor)}`, { cache: "no-store" });
      const payload = (await response.json()) as {
        error?: string;
        data?: { communities: Community[]; joinedIds: string[]; nextCursor: string | null };
      };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Toplulukların devamı yüklenemedi.");
      setCommunities((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...payload.data!.communities.filter((item) => !known.has(item.id))];
      });
      setJoinedIds((current) => [...new Set([...current, ...payload.data!.joinedIds])]);
      setNextCursor(payload.data.nextCursor);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Toplulukların devamı yüklenemedi.");
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div>
      <div className="relative mb-5 max-w-md"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8490a5]" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Topluluk veya alan ara" className="h-11 rounded-xl bg-white pl-10" /></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((community) => {
          const isJoined = joined.has(community.id);
          return (
            <article id={`community-${community.id}`} key={community.id} className="scroll-mt-24 rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.045)] target:ring-2 target:ring-[#2457d6]">
              <div className="flex items-start gap-4">
                <div className={`grid size-14 shrink-0 place-items-center rounded-2xl font-heading text-sm font-extrabold ${accentClasses[community.accent]}`}>{community.initials}</div>
                <div className="min-w-0 flex-1"><p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#7b879c]">{community.category}</p><h2 className="mt-1 text-balance font-heading text-[16px] font-bold leading-5 tracking-[-0.025em] text-[#13213c]">{community.name}</h2></div>
              </div>
              <p className="mt-4 min-h-12 text-xs font-medium leading-5 text-[#63708a]">{community.description}</p>
              <div className="mt-5 flex items-center justify-between border-t border-[#edf0f5] pt-4">
                <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#7b879c]"><UsersRound className="size-3.5" />{community.members.toLocaleString("tr-TR")} üye</span>
                <div className="flex items-center gap-1">{!isAdminPreview && (community.canManage ? <ManageCommunityActions community={community} /> : <ReportButton subjectType="COMMUNITY" subjectId={community.id} subjectLabel={community.name} />)}<Button variant={isJoined ? "secondary" : "outline"} size="sm" title={isAdminPreview ? "Öğrenci önizlemesinde üyelik değiştirilemez" : undefined} disabled={isAdminPreview || pendingId === community.id || community.canManage} onClick={() => void changeMembership(community.id, community.name)} className="h-8 rounded-lg px-3 text-[11px] font-extrabold">{pendingId === community.id ? <LoaderCircle className="size-3.5 animate-spin" /> : isJoined && <Check className="size-3.5" />}{isAdminPreview ? "Önizleme" : community.canManage ? "Yönetici" : isJoined ? "Katıldın" : "Katıl"}</Button></div>
              </div>
            </article>
          );
        })}
      </div>
      {nextCursor && (
        <Button type="button" variant="outline" onClick={() => void loadMore()} disabled={isLoadingMore} className="mt-5 w-full rounded-xl bg-white py-5 text-xs font-extrabold">
          {isLoadingMore && <LoaderCircle className="size-4 animate-spin" />}
          {isLoadingMore ? "Yükleniyor…" : "Daha fazla topluluk yükle"}
        </Button>
      )}
      {shown.length === 0 && <div className="rounded-[24px] border border-dashed border-[#cfd7e4] bg-white/60 px-6 py-16 text-center"><UsersRound className="mx-auto size-8 text-[#9aa5b7]" /><p className="mt-3 text-sm font-bold text-[#33405a]">{communities.length === 0 ? "Bu kampüste henüz topluluk kurulmadı" : "Bu aramayla eşleşen topluluk yok."}</p>{communities.length === 0 && <p className="mx-auto mt-2 max-w-sm text-xs font-medium leading-5 text-[#7b879c]">{isAdminPreview ? "Öğrenciler topluluk kurduğunda burada görünür." : "İlk topluluğu kurarak ortak ilgi alanındaki öğrencileri bir araya getirebilirsin."}</p>}</div>}
    </div>
  );
}
