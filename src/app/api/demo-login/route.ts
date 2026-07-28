import { cookies } from "next/headers";
import { noStoreJson, parseJsonBody, rateLimitedJson } from "@/lib/api";
import {
  isDemoStudentLoginConfigured,
  verifyDemoStudentCredentials,
} from "@/lib/demo-student-auth";
import { createDemoSessionToken } from "@/lib/demo-session-token";
import { DEMO_STUDENTS } from "@/lib/demo-students";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { requestFingerprint } from "@/lib/request-fingerprint";
import { demoStudentLoginSchema } from "@/lib/validators";

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, demoStudentLoginSchema);
  if (!parsed.success) return parsed.response;

  const fingerprint = requestFingerprint(request);
  const [ipLimit, accountLimit] = await Promise.all([
    checkRateLimit(`demo-login:ip:${fingerprint}`, 12, LOGIN_WINDOW_MS, { failureMode: "deny" }),
    checkRateLimit(
      `demo-login:ip-account:${fingerprint}:${parsed.data.accountId}`,
      8,
      LOGIN_WINDOW_MS,
      { failureMode: "deny" },
    ),
  ]);
  if (ipLimit.unavailable || accountLimit.unavailable) {
    return noStoreJson(
      { error: "Güvenli giriş kontrolü şu anda kullanılamıyor. Biraz sonra yeniden dene." },
      { status: 503, headers: { "Retry-After": String(Math.max(ipLimit.retryAfter, accountLimit.retryAfter)) } },
    );
  }
  const blockedLimit = !ipLimit.allowed ? ipLimit : !accountLimit.allowed ? accountLimit : null;
  if (blockedLimit) return rateLimitedJson(blockedLimit.retryAfter);

  const authSecret = process.env.AUTH_SECRET;
  if (
    !hasDatabaseConfig() ||
    !authSecret ||
    !isDemoStudentLoginConfigured(parsed.data.accountId)
  ) {
    return noStoreJson(
      { error: "Tanıtım girişi şu anda hazır değil. Daha sonra yeniden dene." },
      { status: 503 },
    );
  }

  const credentialsValid = await verifyDemoStudentCredentials(
    parsed.data.accountId,
    parsed.data.password,
  );
  if (!credentialsValid) {
    return noStoreJson(
      { error: "Hesap veya parola bilgisi geçersiz." },
      { status: 401 },
    );
  }

  const account = DEMO_STUDENTS[parsed.data.accountId];
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: account.email },
    select: {
      id: true,
      role: true,
      accountStatus: true,
      onboardingCompletedAt: true,
      university: { select: { externalId: true, isActive: true } },
    },
  });
  if (
    !user ||
    user.role !== "STUDENT" ||
    user.accountStatus !== "ACTIVE" ||
    !user.onboardingCompletedAt ||
    !user.university?.isActive ||
    user.university.externalId !== account.universityExternalId
  ) {
    console.error("Demo student account is missing or invalid", { accountId: account.id });
    return noStoreJson(
      { error: "Tanıtım hesabı şu anda hazır değil. Daha sonra yeniden dene." },
      { status: 503 },
    );
  }

  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DURATION_MS);
  const sessionToken = createDemoSessionToken(authSecret, expires);
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId: user.id, expires: { lte: now } } }),
    prisma.session.create({ data: { sessionToken, userId: user.id, expires } }),
  ]);

  const secure = process.env.NODE_ENV === "production";
  (await cookies()).set(
    secure ? "__Secure-authjs.session-token" : "authjs.session-token",
    sessionToken,
    {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      expires,
      priority: "high",
    },
  );

  return noStoreJson({ success: true, data: { href: "/dashboard" } });
}
