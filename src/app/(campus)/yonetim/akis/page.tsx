import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AdminCampusFeedEmpty,
  AdminCampusFeedList,
  AdminCampusFeedSelector,
} from "@/components/moderation/admin-campus-feed";
import { PageHeader } from "@/components/page-header";
import { requireCampusAdminViewer } from "@/lib/access-control";
import { getAdminCampusFeedPreview } from "@/lib/admin-campus-feed";
import { resolveManagementScope } from "@/lib/management-scope";
import { entityIdSchema } from "@/lib/validators";

export const metadata: Metadata = {
  title: "Kampüs akışı önizlemesi",
};

export default async function AdminCampusFeedPage({
  searchParams,
}: {
  searchParams: Promise<{
    universite?: string | string[];
    imlec?: string | string[];
  }>;
}) {
  const viewer = await requireCampusAdminViewer();
  if (!viewer) notFound();

  const params = await searchParams;
  const requestedUniversityId = typeof params.universite === "string"
    ? entityIdSchema.safeParse(params.universite).data ?? null
    : null;
  const cursor = typeof params.imlec === "string"
    ? entityIdSchema.safeParse(params.imlec).data
    : undefined;
  const scope = await resolveManagementScope(viewer, requestedUniversityId);
  const preview = scope.universityId
    ? await getAdminCampusFeedPreview(viewer, scope.universityId, cursor)
    : null;

  return (
    <div className="mx-auto max-w-[1220px]">
      <PageHeader
        eyebrow="Platform yönetimi"
        title="Kampüs akışı önizlemesi"
        description="Her üniversitenin öğrenci akışını, profilindeki kampüsü değiştirmeden ve etkileşim oluşturmadan incele."
      />
      <AdminCampusFeedSelector
        universities={scope.universities}
        selectedUniversityId={scope.universityId}
      />
      {preview ? <AdminCampusFeedList preview={preview} /> : <AdminCampusFeedEmpty />}
    </div>
  );
}
