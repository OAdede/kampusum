import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  AdminCampusFeedEmpty,
  AdminCampusFeedList,
  AdminCampusFeedSelector,
} from "@/components/moderation/admin-campus-feed";
import { FeedView } from "@/components/feed/feed-view";
import { PageHeader } from "@/components/page-header";
import { requireCampusAdminViewer } from "@/lib/access-control";
import { getAdminCampusFeedPreview } from "@/lib/admin-campus-feed";
import { getFeedPageData } from "@/lib/campus-data";
import { resolveManagementScope } from "@/lib/management-scope";
import { entityIdSchema } from "@/lib/validators";
import { getCampusExperienceViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Kampüs akışı" };

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{
    yeni?: string | string[];
    universite?: string | string[];
    imlec?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const viewer = await getCampusExperienceViewer();
  // The (campus) layout redirects unauthenticated visitors, but layout and page
  // render in parallel — returning null here would paint a blank frame first.
  if (!viewer) redirect("/giris");

  if (viewer.systemRole === "ADMIN") {
    const adminViewer = await requireCampusAdminViewer();
    if (!adminViewer) notFound();
    const requestedUniversityId = typeof params.universite === "string"
      ? entityIdSchema.safeParse(params.universite).data ?? null
      : null;
    const cursor = typeof params.imlec === "string"
      ? entityIdSchema.safeParse(params.imlec).data
      : undefined;
    const scope = await resolveManagementScope(adminViewer, requestedUniversityId);
    const preview = scope.universityId
      ? await getAdminCampusFeedPreview(adminViewer, scope.universityId, cursor)
      : null;

    return (
      <>
        <PageHeader
          eyebrow="Platform yöneticisi"
          title="Kampüs akışları"
          description="Üniversite seçerek öğrencilerin gördüğü yerel ve global akışı, profil kampüsünden bağımsız biçimde incele."
        />
        <AdminCampusFeedSelector
          universities={scope.universities}
          selectedUniversityId={scope.universityId}
          actionPath="/akis"
        />
        {preview ? <AdminCampusFeedList preview={preview} actionPath="/akis" /> : <AdminCampusFeedEmpty />}
      </>
    );
  }

  const feed = await getFeedPageData();
  return (
    <>
      <PageHeader eyebrow="Kampüs akışı" title="Kampüste konuşulanlar" description="Duyuruları, öğrenci sorularını ve paylaşılan yeni kaynakları tek akışta takip et." />
      <FeedView viewer={viewer} initialPosts={feed.posts} initialLikedPostIds={feed.likedPostIds} initialSavedPostIds={feed.savedPostIds} initialNextCursor={feed.nextCursor} initialCompose={params.yeni === "1"} />
    </>
  );
}
