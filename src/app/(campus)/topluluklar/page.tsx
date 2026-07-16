import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { CommunitiesView } from "@/components/communities/communities-view";
import { CreateCommunityDialog } from "@/components/communities/create-community-dialog";
import { getCommunitiesPageData } from "@/lib/campus-data";

export const metadata: Metadata = { title: "Topluluklar" };

export default async function CommunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ yeni?: string | string[] }>;
}) {
  const params = await searchParams;
  const { communities, joinedIds, nextCursor } = await getCommunitiesPageData();
  return (
    <>
      <PageHeader eyebrow="Öğrenci toplulukları" title="İnsanını bul" description="İlgine göre toplulukları keşfet, yaklaşan buluşmalarını gör ve kampüste birlikte üretmeye başla." action={<CreateCommunityDialog initialOpen={params.yeni === "1"} />} />
      <CommunitiesView communities={communities} initialJoinedIds={joinedIds} initialNextCursor={nextCursor} />
    </>
  );
}
