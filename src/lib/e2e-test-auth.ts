import "server-only";

import { headers } from "next/headers";

import { isE2ETestAuthEnabled, validateE2ETestHeaders } from "@/lib/e2e-test-auth-core";

export { isE2ETestAuthEnabled } from "@/lib/e2e-test-auth-core";

export async function getE2ETestUserId(): Promise<string | null> {
  if (!isE2ETestAuthEnabled()) return null;
  const requestHeaders = await headers();
  return validateE2ETestHeaders(
    requestHeaders.get("x-kampusum-e2e-user"),
    requestHeaders.get("x-kampusum-e2e-secret"),
  );
}
