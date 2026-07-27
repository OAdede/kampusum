import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { CampusAdminViewer } from "@/lib/access-control";
import type { AdminUserDirectoryFilters } from "@/lib/admin-user-filters";
import { SYSTEM_EDITOR_USER_ID } from "@/data/global-starter-content";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";

export const ADMIN_USER_PAGE_SIZE = 25;

export interface AdminUserDirectoryItem {
  id: string;
  name: string;
  email: string | null;
  universityName: string;
  department: string | null;
  role: "STUDENT" | "MODERATOR" | "ADMIN";
  campusRole: "STUDENT" | "GRADUATE" | "STAFF";
  accountStatus: "ACTIVE" | "SUSPENDED" | "DELETION_PENDING" | "DELETED";
  linkedInConnected: boolean;
  academicEmailVerified: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  contentCount: number;
  deletionState:
    | "DELETION_PENDING"
    | "PROCESSING"
    | "FAILED_RETRYABLE"
    | "COMPLETED"
    | "CANCELLED"
    | null;
}

export interface AdminUserDirectorySnapshot {
  users: AdminUserDirectoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function emptySnapshot(): AdminUserDirectorySnapshot {
  return {
    users: [],
    total: 0,
    page: 1,
    pageSize: ADMIN_USER_PAGE_SIZE,
    totalPages: 1,
  };
}

export async function getAdminUsers(
  viewer: CampusAdminViewer,
  universityId: string | null,
  filters: AdminUserDirectoryFilters,
): Promise<AdminUserDirectorySnapshot> {
  if (
    viewer.systemRole !== "ADMIN" ||
    viewer.accountStatus !== "ACTIVE" ||
    viewer.id === "demo-student" ||
    !hasDatabaseConfig()
  ) {
    return emptySnapshot();
  }

  const where: Prisma.UserWhereInput = {
    id: { not: SYSTEM_EDITOR_USER_ID },
    ...(universityId ? { universityId } : {}),
    ...(filters.status !== "ALL" ? { accountStatus: filters.status } : {}),
    ...(filters.role !== "ALL" ? { role: filters.role } : {}),
    ...(filters.query
      ? {
          OR: [
            { name: { contains: filters.query, mode: "insensitive" } },
            { email: { contains: filters.query, mode: "insensitive" } },
            { department: { contains: filters.query, mode: "insensitive" } },
            { faculty: { contains: filters.query, mode: "insensitive" } },
            { university: { name: { contains: filters.query, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const prisma = getPrisma();
  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_USER_PAGE_SIZE));
  const page = Math.min(filters.page, totalPages);
  const users = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * ADMIN_USER_PAGE_SIZE,
    take: ADMIN_USER_PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      role: true,
      campusRole: true,
      accountStatus: true,
      academicEmailVerifiedAt: true,
      onboardingCompletedAt: true,
      createdAt: true,
      university: { select: { name: true } },
      accounts: {
        where: { provider: "linkedin" },
        select: { id: true },
        take: 1,
      },
      deletionRequest: { select: { state: true } },
      _count: {
        select: {
          posts: true,
          resources: true,
          eventsCreated: true,
          communitiesCreated: true,
        },
      },
    },
  });

  return {
    total,
    page,
    pageSize: ADMIN_USER_PAGE_SIZE,
    totalPages,
    users: users.map((user) => ({
      id: user.id,
      name: user.name || (user.accountStatus === "DELETED"
        ? "Anonimleştirilmiş kullanıcı"
        : "İsimsiz kullanıcı"),
      email: user.accountStatus === "DELETED" ? null : user.email,
      universityName: user.university?.name ?? "Üniversite seçilmedi",
      department: user.department,
      role: user.role,
      campusRole: user.campusRole,
      accountStatus: user.accountStatus,
      linkedInConnected: user.accounts.length > 0,
      academicEmailVerified: Boolean(user.academicEmailVerifiedAt),
      onboardingCompleted: Boolean(user.onboardingCompletedAt),
      createdAt: user.createdAt.toISOString(),
      contentCount:
        user._count.posts +
        user._count.resources +
        user._count.eventsCreated +
        user._count.communitiesCreated,
      deletionState: user.deletionRequest?.state ?? null,
    })),
  };
}
