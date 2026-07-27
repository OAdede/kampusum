import { describe, expect, it } from "vitest";

import { adminActivityKinds } from "@/lib/admin-activity-types";

// `AdminAuditEvent.action` is a plain String column, so nothing in the database
// stops the ledger writer and reader from drifting apart. They used to be two
// hand-maintained lists: adding an action to `lib/admin-audit` compiled cleanly
// and produced ledger rows the activity feed silently dropped. Both now derive
// from this array (`AdminAuditAction = AdminActivityKind`), and the feed's
// `Record<AdminActivityKind, …>` config makes the UI side exhaustive at compile
// time. What is left to pin at runtime is the vocabulary itself.
describe("admin activity vocabulary", () => {
  it("has no duplicate or malformed action names", () => {
    expect(new Set(adminActivityKinds).size).toBe(adminActivityKinds.length);
    for (const kind of adminActivityKinds) {
      expect(kind).toMatch(/^[A-Z][A-Z_]*[A-Z]$/);
    }
  });

  it("covers the administrator actions that must stay accountable", () => {
    // Reading another campus through student preview reaches private uploads,
    // so it has to leave a ledger entry like every other admin-visible action.
    expect(adminActivityKinds).toContain("ADMIN_STUDENT_PREVIEW");
    expect(adminActivityKinds).toContain("MODERATION_ACTION");
    expect(adminActivityKinds).toContain("ACCOUNT_DELETED");
    expect(adminActivityKinds).toContain("ACCOUNT_DELETION_REQUESTED");
  });
});
