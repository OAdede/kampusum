import { z } from "zod";

export const adminUserStatuses = [
  "ALL",
  "ACTIVE",
  "SUSPENDED",
  "DELETION_PENDING",
  "DELETED",
] as const;

export const adminUserRoles = ["ALL", "STUDENT", "MODERATOR", "ADMIN"] as const;

export type AdminUserStatusFilter = (typeof adminUserStatuses)[number];
export type AdminUserRoleFilter = (typeof adminUserRoles)[number];

export interface AdminUserDirectoryFilters {
  query: string;
  status: AdminUserStatusFilter;
  role: AdminUserRoleFilter;
  page: number;
}

const filtersSchema = z.object({
  query: z.string().trim().max(80).catch(""),
  status: z.enum(adminUserStatuses).catch("ALL"),
  role: z.enum(adminUserRoles).catch("ALL"),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseAdminUserDirectoryFilters(input: {
  q?: string | string[];
  hesap?: string | string[];
  rol?: string | string[];
  sayfa?: string | string[];
}): AdminUserDirectoryFilters {
  return filtersSchema.parse({
    query: firstValue(input.q),
    status: firstValue(input.hesap),
    role: firstValue(input.rol),
    page: firstValue(input.sayfa),
  });
}

export function adminUserDirectoryHref(
  filters: AdminUserDirectoryFilters,
  universityId: string | null,
  page: number,
): string {
  const params = new URLSearchParams();
  if (universityId) params.set("universite", universityId);
  if (filters.query) params.set("q", filters.query);
  if (filters.status !== "ALL") params.set("hesap", filters.status);
  if (filters.role !== "ALL") params.set("rol", filters.role);
  if (page > 1) params.set("sayfa", String(page));
  const query = params.toString();
  return `/yonetim/moderasyon${query ? `?${query}` : ""}#kullanicilar`;
}
