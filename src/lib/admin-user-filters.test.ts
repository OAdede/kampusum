import { describe, expect, it } from "vitest";
import {
  adminUserDirectoryHref,
  parseAdminUserDirectoryFilters,
} from "@/lib/admin-user-filters";

describe("admin user directory filters", () => {
  it("normalizes valid query parameters", () => {
    expect(parseAdminUserDirectoryFilters({
      q: "  bilgisayar  ",
      hesap: "SUSPENDED",
      rol: "MODERATOR",
      sayfa: "3",
    })).toEqual({
      query: "bilgisayar",
      status: "SUSPENDED",
      role: "MODERATOR",
      page: 3,
    });
  });

  it("falls back safely for invalid or repeated values", () => {
    expect(parseAdminUserDirectoryFilters({
      q: ["Ozan", "ignored"],
      hesap: "UNKNOWN",
      rol: "OWNER",
      sayfa: "-4",
    })).toEqual({
      query: "Ozan",
      status: "ALL",
      role: "ALL",
      page: 1,
    });
  });

  it("preserves active filters in pagination links", () => {
    expect(adminUserDirectoryHref({
      query: "yapay zeka",
      status: "ACTIVE",
      role: "STUDENT",
      page: 2,
    }, "university-1", 4)).toBe(
      "/yonetim/moderasyon?universite=university-1&q=yapay+zeka&hesap=ACTIVE&rol=STUDENT&sayfa=4#kullanicilar",
    );
  });
});
