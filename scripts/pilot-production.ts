import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeBaseUrl } from "./smoke-production";

const DEFAULT_BASE_URL = "https://kampusum-ecru.vercel.app";
const DEFAULT_USER_COUNT = 20;
const DEFAULT_TIMEOUT_MS = 10_000;

type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

type PilotScenario = {
  name: string;
  path: string;
  method?: "GET" | "POST";
  body?: Record<string, unknown>;
  expectedStatus: number;
  contract: "HTML" | "HEALTH" | "PROTECTED" | "CRON" | "ADMIN";
};

export type PilotRequestResult = {
  userId: string;
  scenario: string;
  status: number | null;
  durationMs: number;
  passed: boolean;
  detail: string;
};

export type ProductionPilotReport = {
  baseUrl: string;
  virtualUsers: number;
  totalRequests: number;
  passedRequests: number;
  failedRequests: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  statusCounts: Record<string, number>;
  warnings: string[];
  results: PilotRequestResult[];
};

const policyPaths = [
  "/giris",
  "/kullanim-kosullari",
  "/gizlilik",
  "/topluluk-kurallari",
] as const;

const protectedActions: PilotScenario[] = [
  {
    name: "Gönderi oluşturma yetkisi",
    path: "/api/posts",
    method: "POST",
    body: { content: "Sentetik pilot", type: "UPDATE", tags: [] },
    expectedStatus: 403,
    contract: "PROTECTED",
  },
  {
    name: "Etkinlik oluşturma yetkisi",
    path: "/api/events",
    method: "POST",
    body: {
      title: "Sentetik pilot",
      description: "Yalnızca yetki sınırı testi.",
      organizer: "Kampüsüm pilotu",
      category: "Diğer",
      location: "Çevrim içi",
      startsAt: "2030-01-01T10:00:00.000Z",
      coverColor: "#2457D6",
      tags: [],
    },
    expectedStatus: 403,
    contract: "PROTECTED",
  },
  {
    name: "Kaynak oluşturma yetkisi",
    path: "/api/resources",
    method: "POST",
    body: {
      title: "Sentetik pilot",
      description: "Yalnızca yetki sınırı testi.",
      category: "LINK",
      url: "https://example.com",
      tags: [],
    },
    expectedStatus: 403,
    contract: "PROTECTED",
  },
  {
    name: "Bağlantı isteği yetkisi",
    path: "/api/connections",
    method: "POST",
    body: { recipientId: "synthetic-pilot-user" },
    expectedStatus: 403,
    contract: "PROTECTED",
  },
  {
    name: "Şikâyet oluşturma yetkisi",
    path: "/api/report",
    method: "POST",
    body: { subjectType: "POST", subjectId: "synthetic-pilot-post", reason: "SPAM" },
    expectedStatus: 403,
    contract: "PROTECTED",
  },
];

function assertContract(
  scenario: PilotScenario,
  response: Response,
  text: string,
): string {
  if (response.status !== scenario.expectedStatus) {
    throw new Error(
      `${scenario.expectedStatus} beklenirken ${response.status} döndü.`,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const cacheControl = response.headers.get("cache-control") ?? "";

  if (scenario.contract === "HTML") {
    if (!contentType.includes("text/html") || text.trim().length < 500) {
      throw new Error("Sayfa dolu bir HTML yanıtı vermedi.");
    }
    if (scenario.path === "/") {
      if (response.headers.get("x-content-type-options") !== "nosniff") {
        throw new Error("X-Content-Type-Options güvenlik başlığı eksik.");
      }
      if (response.headers.get("x-frame-options") !== "DENY") {
        throw new Error("X-Frame-Options güvenlik başlığı eksik.");
      }
    }
    return "Sayfa erişilebilir.";
  }

  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(text);
    body = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    throw new Error("API geçerli JSON döndürmedi.");
  }

  if (!cacheControl.includes("no-store")) {
    throw new Error("Hassas API yanıtı önbelleğe kapatılmamış.");
  }

  if (scenario.contract === "HEALTH") {
    if (body?.status !== "ok") {
      throw new Error("Veritabanı sağlık yanıtı ok değil.");
    }
    return "Neon bağlantısı sağlıklı.";
  }

  if (scenario.contract === "CRON" && body?.error !== "Unauthorized") {
    throw new Error("Cron rotası beklenen yetkisiz yanıtını vermedi.");
  }
  if (scenario.contract !== "CRON" && typeof body?.error !== "string") {
    throw new Error("Yetki reddi açıklaması eksik.");
  }

  return "Yetkisiz işlem güvenle engellendi.";
}

function scenariosForUser(index: number): PilotScenario[] {
  const policyPath = policyPaths[index % policyPaths.length];
  const protectedAction = protectedActions[index % protectedActions.length];
  const privilegedBoundary: PilotScenario = index % 2 === 0
    ? {
        name: "Cron sırrı koruması",
        path: "/api/cron/fetch-events",
        expectedStatus: 401,
        contract: "CRON",
      }
    : {
        name: "Yönetici rolü koruması",
        path: "/api/admin/events/review",
        method: "POST",
        body: {},
        expectedStatus: 403,
        contract: "ADMIN",
      };

  return [
    {
      name: "Ana sayfa",
      path: "/",
      expectedStatus: 200,
      contract: "HTML",
    },
    {
      name: "Giriş ve politika sayfası",
      path: policyPath,
      expectedStatus: 200,
      contract: "HTML",
    },
    {
      name: "Veritabanı sağlık hattı",
      path: "/api/health",
      expectedStatus: 200,
      contract: "HEALTH",
    },
    protectedAction,
    privilegedBoundary,
  ];
}

async function executeScenario(
  baseUrl: URL,
  userId: string,
  scenario: PilotScenario,
  fetchImpl: FetchLike,
  timeoutMs: number,
): Promise<PilotRequestResult> {
  const startedAt = performance.now();
  let status: number | null = null;
  try {
    const response = await fetchImpl(new URL(scenario.path, baseUrl), {
      method: scenario.method ?? "GET",
      body: scenario.body ? JSON.stringify(scenario.body) : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        Accept: "application/json, text/html;q=0.9",
        "Content-Type": "application/json",
        "User-Agent": "Kampusum-Synthetic-Pilot/1.0",
        "X-Kampusum-Pilot-User": userId,
      },
    });
    status = response.status;
    const text = await response.text();
    const detail = assertContract(scenario, response, text);
    return {
      userId,
      scenario: scenario.name,
      status: response.status,
      durationMs: Math.round(performance.now() - startedAt),
      passed: true,
      detail,
    };
  } catch (error) {
    return {
      userId,
      scenario: scenario.name,
      status,
      durationMs: Math.round(performance.now() - startedAt),
      passed: false,
      detail: error instanceof Error ? error.message : "Bilinmeyen pilot hatası.",
    };
  }
}

function percentile(values: number[], ratio: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * ratio) - 1)];
}

export async function runProductionPilot(
  baseUrl: URL,
  virtualUsers = DEFAULT_USER_COUNT,
  fetchImpl: FetchLike = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<ProductionPilotReport> {
  if (!Number.isInteger(virtualUsers) || virtualUsers < 1 || virtualUsers > 50) {
    throw new Error("Sanal kullanıcı sayısı 1 ile 50 arasında olmalı.");
  }

  const userRuns = Array.from({ length: virtualUsers }, (_, index) => {
    const userId = `pilot-${String(index + 1).padStart(2, "0")}`;
    return (async () => {
      const results: PilotRequestResult[] = [];
      for (const scenario of scenariosForUser(index)) {
        results.push(
          await executeScenario(baseUrl, userId, scenario, fetchImpl, timeoutMs),
        );
      }
      return results;
    })();
  });

  const results = (await Promise.all(userRuns)).flat();
  const durations = results.map((result) => result.durationMs);
  const statusCounts = results.reduce<Record<string, number>>((counts, result) => {
    const key = result.status === null ? "NETWORK_ERROR" : String(result.status);
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
  const p95Ms = percentile(durations, 0.95);
  const maxMs = Math.max(0, ...durations);
  const warnings: string[] = [];

  if (p95Ms > 2_500) {
    warnings.push(`P95 yanıt süresi ${p95Ms} ms; hedef 2500 ms altında.`);
  }
  if (maxMs > 5_000) {
    warnings.push(`En yavaş yanıt ${maxMs} ms; soğuk başlatma veya sorgu gecikmesi incelenmeli.`);
  }

  const passedRequests = results.filter((result) => result.passed).length;
  return {
    baseUrl: baseUrl.origin,
    virtualUsers,
    totalRequests: results.length,
    passedRequests,
    failedRequests: results.length - passedRequests,
    p50Ms: percentile(durations, 0.5),
    p95Ms,
    maxMs,
    statusCounts,
    warnings,
    results,
  };
}

function parseInteger(value: string | undefined, fallback: number, label: string): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`${label} tam sayı olmalı.`);
  return parsed;
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  const positionalUrl = argv.find((value) => !value.startsWith("--"));
  const baseUrl = normalizeBaseUrl(
    positionalUrl ?? process.env.PILOT_BASE_URL ?? DEFAULT_BASE_URL,
  );
  const virtualUsers = parseInteger(
    process.env.PILOT_USERS,
    DEFAULT_USER_COUNT,
    "PILOT_USERS",
  );
  const timeoutMs = parseInteger(
    process.env.PILOT_TIMEOUT_MS,
    DEFAULT_TIMEOUT_MS,
    "PILOT_TIMEOUT_MS",
  );

  console.log(
    `Kampüsüm sentetik production pilotu\nHedef: ${baseUrl.origin}\nSanal kullanıcı: ${virtualUsers}\n`,
  );
  const report = await runProductionPilot(baseUrl, virtualUsers, fetch, timeoutMs);

  const scenarioNames = [...new Set(report.results.map((result) => result.scenario))];
  for (const name of scenarioNames) {
    const group = report.results.filter((result) => result.scenario === name);
    const passed = group.filter((result) => result.passed).length;
    console.log(`${passed === group.length ? "[PASS]" : "[FAIL]"} ${name}: ${passed}/${group.length}`);
  }

  for (const failure of report.results.filter((result) => !result.passed).slice(0, 10)) {
    console.log(`[FAIL] ${failure.userId} / ${failure.scenario}: ${failure.detail}`);
  }
  for (const warning of report.warnings) console.log(`[WARN] ${warning}`);

  console.log(
    `\nSonuç: ${report.passedRequests}/${report.totalRequests} istek başarılı.` +
      `\nDurumlar: ${JSON.stringify(report.statusCounts)}` +
      `\nSüreler: P50 ${report.p50Ms} ms · P95 ${report.p95Ms} ms · Maksimum ${report.maxMs} ms`,
  );
  return report.failedRequests === 0 ? 0 : 1;
}

const scriptPath = process.argv[1] ? resolve(process.argv[1]).toLowerCase() : "";
const modulePath = resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (scriptPath === modulePath) {
  main()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error: unknown) => {
      console.error(
        `[FAIL] Pilot başlatılamadı: ${error instanceof Error ? error.message : String(error)}`,
      );
      process.exitCode = 1;
    });
}
