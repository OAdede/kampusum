import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCommandHeader } from "@/components/moderation/admin-command-header";
import { AdminActivityFeed } from "@/components/moderation/admin-activity-feed";
import { AdminUserDirectory } from "@/components/moderation/admin-user-directory";
import { ManagementScopeBar } from "@/components/moderation/management-scope-bar";
import { EventCandidateQueue } from "@/components/moderation/event-candidate-queue";
import { EventSourceHealth } from "@/components/moderation/event-source-health";
import { ModerationQueue } from "@/components/moderation/moderation-queue";
import { SuspendedUsers } from "@/components/moderation/suspended-users";
import { getEventSourceHealth, getPendingEventCandidates } from "@/lib/event-moderation";
import { getEventSourceHealthState } from "@/lib/event-moderation-types";
import { getModerationQueue, getSuspendedUsers } from "@/lib/moderation";
import {
  isCampusAdminViewer,
  requireCampusModeratorViewer,
} from "@/lib/access-control";
import { getAdminActivity } from "@/lib/admin-activity";
import { parseAdminUserDirectoryFilters } from "@/lib/admin-user-filters";
import { getAdminUsers } from "@/lib/admin-users";
import { resolveManagementScope } from "@/lib/management-scope";
import { entityIdSchema } from "@/lib/validators";

export const metadata: Metadata = {
  title: "Yönetim merkezi",
};

export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{
    universite?: string | string[];
    q?: string | string[];
    hesap?: string | string[];
    rol?: string | string[];
    sayfa?: string | string[];
  }>;
}) {
  const viewer = await requireCampusModeratorViewer();
  if (!viewer) notFound();
  const adminViewer = isCampusAdminViewer(viewer) ? viewer : null;
  const params = await searchParams;
  const rawUniversityId = params.universite;
  const requestedUniversityId = typeof rawUniversityId === "string"
    ? entityIdSchema.safeParse(rawUniversityId).data ?? null
    : null;
  const userFilters = parseAdminUserDirectoryFilters(params);
  const scope = await resolveManagementScope(viewer, requestedUniversityId);
  const [items, suspendedUsers, eventCandidates, eventSources, adminActivity, adminUsers] = await Promise.all([
    getModerationQueue(viewer, scope.universityId),
    getSuspendedUsers(viewer, scope.universityId),
    getPendingEventCandidates(viewer, scope.universityId),
    getEventSourceHealth(viewer, scope.universityId),
    adminViewer ? getAdminActivity(adminViewer, scope.universityId) : Promise.resolve(null),
    adminViewer ? getAdminUsers(adminViewer, scope.universityId, userFilters) : Promise.resolve(null),
  ]);

  const unhealthySourceCount = eventSources.filter(
    (source) => getEventSourceHealthState(source) !== "HEALTHY",
  ).length;

  return (
    <div className="mx-auto max-w-[1220px]">
      <AdminCommandHeader
        role={viewer.systemRole}
        universityName={scope.label}
        isPlatformWide={scope.isPlatformWide}
        openReportCount={items.length}
        pendingEventCount={eventCandidates.length}
        suspendedUserCount={suspendedUsers.length}
        eventSourceCount={eventSources.length}
        unhealthySourceCount={unhealthySourceCount}
        recentActivityCount={adminActivity?.items.length ?? 0}
        registeredUserCount={adminActivity?.summary.totalUserCount ?? 0}
      />
      {adminViewer && (
        <ManagementScopeBar
          universities={scope.universities}
          selectedUniversityId={scope.universityId}
          scopeLabel={scope.label}
        />
      )}
      {adminUsers && (
        <div id="kullanicilar" className="scroll-mt-24">
          <AdminUserDirectory
            snapshot={adminUsers}
            filters={{ ...userFilters, page: adminUsers.page }}
            universityId={scope.universityId}
            scopeLabel={scope.label}
          />
        </div>
      )}
      {adminActivity && (
        <div id="platform-hareketleri" className="scroll-mt-24">
          <AdminActivityFeed activity={adminActivity} scopeLabel={scope.label} />
        </div>
      )}
      <div id="resmi-etkinlikler" className="scroll-mt-24">
        <EventCandidateQueue initialCandidates={eventCandidates} />
      </div>
      <div id="kullanici-bildirimleri" className="scroll-mt-24">
        <ModerationQueue initialItems={items} />
      </div>
      <div id="kisitli-hesaplar" className="scroll-mt-24">
        <SuspendedUsers initialUsers={suspendedUsers} />
      </div>
      {viewer.systemRole === "ADMIN" && (
        <div id="etkinlik-kaynaklari" className="scroll-mt-24">
          <EventSourceHealth
            initialSources={eventSources}
            universities={scope.universities}
            selectedUniversityId={scope.universityId}
          />
        </div>
      )}
    </div>
  );
}
