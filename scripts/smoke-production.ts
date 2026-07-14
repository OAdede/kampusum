import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_BASE_URL = "https://kampusum-ecru.vercel.app";
const DEFAULT_TIMEOUT_MS = 10_000;

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export type SmokeCheckResult = {
  name: string;
  passed: boolean;
  detail: string;
};

export function normalizeBaseUrl(input: string): URL {
  const value = input.trim();
  if (!value) throw new Error("Canlı site adresi boş olamaz.");

  const parsed = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);

  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLocalhost)) {
    throw new Error("Canlı ortam kontrolü HTTPS adresi gerektirir.");
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("Site adresinde kullanıcı bilgisi, sorgu veya fragment bulunamaz.");
  }
  if (parsed.pathname !== "/" && parsed.pathname !== "") {
    throw new Error("Yalnızca site kök adresini girin; örnek: https://kampusum-ecru.vercel.app");
  }

  return new URL(parsed.origin);
}

function parseJson(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function runCheck(name: string, check: () => Promise<string>): Promise<SmokeCheckResult> {
  try {
    return { name, passed: true, detail: await check() };
  } catch (error) {
    return {
      name,
      passed: false,
      detail: error instanceof Error ? error.message : "Bilinmeyen doğrulama hatası.",
    };
  }
}

export async function runSmokeChecks(
  baseUrl: URL,
  fetchImpl: FetchLike = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<SmokeCheckResult[]> {
  const request = (pathname: string, init?: RequestInit) =>
    fetchImpl(new URL(pathname, baseUrl), {
      ...init,
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Accept: "application/json, text/html;q=0.9",
        "User-Agent": "Kampusum-Production-Smoke-Test/1.0",
        ...init?.headers,
      },
    });

  return Promise.all([
    runCheck("Uygulama ve güvenlik başlıkları", async () => {
      const response = await request("/");
      const html = await response.text();
      assert(response.status === 200, `Ana sayfa ${response.status} döndürdü; 200 bekleniyordu.`);
      assert(response.headers.get("content-type")?.includes("text/html"), "Ana sayfa HTML döndürmedi.");
      assert(html.trim().length > 500, "Ana sayfa içeriği beklenenden kısa veya boş.");
      assert(html.includes("Kamp"), "Ana sayfada Kampüsüm marka içeriği bulunamadı.");
      assert(response.headers.get("x-content-type-options") === "nosniff", "X-Content-Type-Options eksik.");
      assert(response.headers.get("x-frame-options") === "DENY", "X-Frame-Options eksik veya yanlış.");
      assert(
        response.headers.get("referrer-policy") === "strict-origin-when-cross-origin",
        "Referrer-Policy eksik veya yanlış.",
      );
      assert(response.headers.get("content-security-policy")?.includes("default-src 'self'"), "CSP eksik.");
      if (baseUrl.protocol === "https:") {
        assert(response.headers.get("strict-transport-security")?.includes("max-age="), "HSTS eksik.");
      }
      return "Ana sayfa erişilebilir ve temel güvenlik başlıkları aktif.";
    }),

    runCheck("Veritabanı sağlık kontrolü", async () => {
      const response = await request("/api/health");
      const body = parseJson(await response.text());
      assert(response.status === 200, `/api/health ${response.status} döndürdü; 200 bekleniyordu.`);
      assert(body?.status === "ok", `/api/health beklenen { status: \"ok\" } yanıtını vermedi.`);
      assert(response.headers.get("cache-control")?.includes("no-store"), "Sağlık yanıtı önbelleğe kapatılmamış.");
      return "Neon bağlantısı çalışıyor ve sağlık yanıtı ok.";
    }),

    runCheck("Cron yetkisiz erişim koruması", async () => {
      const response = await request("/api/cron/fetch-events");
      const body = parseJson(await response.text());
      assert(response.status === 401, `Secretsiz cron isteği ${response.status} döndürdü; 401 bekleniyordu.`);
      assert(body?.error === "Unauthorized", "Cron rotası beklenen yetkisiz yanıtını vermedi.");
      assert(response.headers.get("cache-control")?.includes("no-store"), "Cron hata yanıtı önbelleğe kapatılmamış.");
      return "CRON_SECRET olmadan erişim 401 ile engelleniyor.";
    }),

    runCheck("Yönetici rotası yetkisiz erişim koruması", async () => {
      const response = await request("/api/admin/events/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      assert(response.status === 403, `Oturumsuz yönetici isteği ${response.status} döndürdü; 403 bekleniyordu.`);
      assert(response.headers.get("cache-control")?.includes("no-store"), "Yönetici hata yanıtı önbelleğe kapatılmamış.");
      return "Oturumsuz kullanıcı yönetici rotasından 403 ile engelleniyor.";
    }),
  ]);
}

function parseTimeout(value: string | undefined): number {
  if (!value) return DEFAULT_TIMEOUT_MS;
  const timeout = Number(value);
  if (!Number.isInteger(timeout) || timeout < 1_000 || timeout > 30_000) {
    throw new Error("SMOKE_TIMEOUT_MS 1000 ile 30000 arasında bir tam sayı olmalıdır.");
  }
  return timeout;
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  const positionalUrl = argv.find((value) => !value.startsWith("--"));
  const baseUrl = normalizeBaseUrl(positionalUrl ?? process.env.SMOKE_BASE_URL ?? DEFAULT_BASE_URL);
  const timeoutMs = parseTimeout(process.env.SMOKE_TIMEOUT_MS);

  console.log(`Kampüsüm production smoke test\nHedef: ${baseUrl.origin}\n`);
  const results = await runSmokeChecks(baseUrl, fetch, timeoutMs);

  for (const result of results) {
    console.log(`${result.passed ? "[PASS]" : "[FAIL]"} ${result.name}: ${result.detail}`);
  }

  const passed = results.filter((result) => result.passed).length;
  console.log(`\nSonuç: ${passed}/${results.length} kontrol başarılı.`);
  return passed === results.length ? 0 : 1;
}

const scriptPath = process.argv[1] ? resolve(process.argv[1]).toLowerCase() : "";
const modulePath = resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (scriptPath === modulePath) {
  main()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error: unknown) => {
      console.error(`[FAIL] Smoke test başlatılamadı: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    });
}
