import "server-only";

import { hasAdminAccess, hasModeratorAccess } from "@/lib/access-control-core";
import type { Viewer } from "@/lib/mock-data";
import {
  requireApiViewer,
  requireOnboardedViewer,
  type CampusViewer,
} from "@/lib/viewer";

export type ActiveAdminViewer = Viewer & {
  accountStatus: "ACTIVE";
  systemRole: "ADMIN";
};

export type CampusModeratorViewer = CampusViewer & {
  systemRole: "MODERATOR" | "ADMIN";
};

export type CampusAdminViewer = CampusViewer & {
  systemRole: "ADMIN";
};

export function isCampusAdminViewer(
  viewer: CampusModeratorViewer,
): viewer is CampusAdminViewer {
  return hasAdminAccess(viewer.systemRole);
}

export async function requireActiveAdminViewer(): Promise<ActiveAdminViewer | null> {
  const viewer = await requireApiViewer();
  if (!viewer || !hasAdminAccess(viewer.systemRole)) return null;
  return viewer as ActiveAdminViewer;
}

export async function requireCampusModeratorViewer(): Promise<CampusModeratorViewer | null> {
  const viewer = await requireOnboardedViewer();
  if (!viewer || viewer.accountStatus !== "ACTIVE" || !hasModeratorAccess(viewer.systemRole)) return null;
  return viewer as CampusModeratorViewer;
}

export async function requireCampusAdminViewer(): Promise<CampusAdminViewer | null> {
  const viewer = await requireOnboardedViewer();
  if (!viewer || viewer.accountStatus !== "ACTIVE" || !hasAdminAccess(viewer.systemRole)) return null;
  return viewer as CampusAdminViewer;
}
