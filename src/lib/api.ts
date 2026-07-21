import "server-only";

import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { isTrustedMutationRequest } from "@/lib/access-control-core";

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<{ success: true; data: T } | { success: false; response: NextResponse }> {
  const untrusted = rejectUntrustedMutation(request);
  if (untrusted) return { success: false, response: untrusted };

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      success: false,
      response: NextResponse.json({ error: "Geçerli bir JSON gövdesi gönderin." }, { status: 400 }),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Gönderilen bilgiler geçersiz.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      ),
    };
  }

  return { success: true, data: parsed.data };
}

export function noStoreJson<T>(body: T, init?: ResponseInit): NextResponse<T> {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export function rateLimitedJson(retryAfter: number): NextResponse {
  return noStoreJson(
    { error: "Çok hızlı işlem yapıyorsun. Biraz bekleyip yeniden dene." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}

export function rejectUntrustedMutation(request: Request): NextResponse | null {
  if (isTrustedMutationRequest(request)) return null;
  return noStoreJson(
    { error: "Güvenlik doğrulaması başarısız. Sayfayı yenileyip yeniden dene." },
    { status: 403 },
  );
}
