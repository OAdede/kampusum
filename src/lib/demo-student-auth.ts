import "server-only";

import { verifyDemoStudentPassword } from "@/lib/demo-password-core";
import {
  DEMO_STUDENTS,
  type DemoStudentAccountId,
} from "@/lib/demo-students";

export function isDemoStudentLoginConfigured(accountId?: DemoStudentAccountId): boolean {
  const accountIds = accountId ? [accountId] : Object.keys(DEMO_STUDENTS) as DemoStudentAccountId[];
  return accountIds.every((id) => {
    const environmentKey = DEMO_STUDENTS[id].passwordHashEnvironmentKey;
    return Boolean(process.env[environmentKey]);
  });
}

export async function verifyDemoStudentCredentials(
  accountId: DemoStudentAccountId,
  password: string,
): Promise<boolean> {
  const account = DEMO_STUDENTS[accountId];
  const encodedHash = process.env[account.passwordHashEnvironmentKey];
  if (!encodedHash) return false;
  return verifyDemoStudentPassword(password, encodedHash);
}
