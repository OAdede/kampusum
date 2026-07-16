import type { Metadata } from "next";
import { FeedView } from "@/components/feed/feed-view";
import { PageHeader } from "@/components/page-header";
import { getFeedPageData } from "@/lib/campus-data";
import { getCurrentViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Kampüs akışı" };

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ yeni?: string | string[] }>;
}) {
  const params = await searchParams;
  const [viewer, feed] = await Promise.all([getCurrentViewer(), getFeedPageData()]);
  if (!viewer) return null;
  return (
    <>
      <PageHeader eyebrow="Kampüs akışı" title="Kampüste konuşulanlar" description="Duyuruları, öğrenci sorularını ve paylaşılan yeni kaynakları tek akışta takip et." />
      <FeedView viewer={viewer} initialPosts={feed.posts} initialLikedPostIds={feed.likedPostIds} initialSavedPostIds={feed.savedPostIds} initialNextCursor={feed.nextCursor} initialCompose={params.yeni === "1"} />
    </>
  );
}
