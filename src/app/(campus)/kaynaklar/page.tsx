import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { ResourceLibrary } from "@/components/resources/resource-library";
import { getResourcesPageData } from "@/lib/campus-data";
import { getCampusExperienceViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Kaynaklar" };

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ yeni?: string | string[] }>;
}) {
  const params = await searchParams;
  const [viewer, data] = await Promise.all([getCampusExperienceViewer(), getResourcesPageData()]);
  // The (campus) layout redirects unauthenticated visitors, but layout and page
  // render in parallel — returning null here would paint a blank frame first.
  if (!viewer) redirect("/giris");

  return (
    <>
      <PageHeader eyebrow="Ortak kütüphane" title="Bilgi paylaştıkça büyür" description="Ders notlarını, sunumları, çıkmış soruları ve yararlı bağlantıları bölüm arkadaşlarınla paylaş." />
      <ResourceLibrary initialOpen={params.yeni === "1"} initialResources={data.resources} initialSavedIds={data.savedIds} initialNextCursor={data.nextCursor} viewerName={viewer.name} />
    </>
  );
}
