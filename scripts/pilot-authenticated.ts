import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import pg from "pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "../src/lib/database-url";
import { PRIVACY_VERSION, TERMS_VERSION } from "../src/lib/policies";

const USER_COUNT = 20;
const FEATURED_EXTERNAL_IDS = [124902, 122571, 115069] as const;
const STARTUP_TIMEOUT_MS = 60_000;
const COMMAND_TIMEOUT_MS = 120_000;

type JsonRecord = Record<string, unknown>;

type PilotUser = {
  id: string;
  index: number;
  universityIndex: number;
};

type ApiResult = {
  status: number;
  body: JsonRecord;
  durationMs: number;
};

type CreatedEntity = {
  id: string;
};

type ConnectionEntity = CreatedEntity & {
  conversationId: string;
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function asRecord(value: unknown, label: string): JsonRecord {
  assert(value !== null && typeof value === "object" && !Array.isArray(value), `${label} nesne değil.`);
  return value as JsonRecord;
}

function dataRecord(body: JsonRecord, label: string): JsonRecord {
  return asRecord(body.data, `${label} data`);
}

function requiredString(value: unknown, label: string): string {
  assert(typeof value === "string" && value.length > 0, `${label} eksik.`);
  return value;
}

function withPilotSchema(base: string, schema: string): string {
  const url = new URL(base);
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.set("schema", schema);
  url.searchParams.delete("options");
  return url.toString();
}

function directDatabaseConnectionString(base: string): string {
  const url = new URL(base);
  if (url.hostname.endsWith(".neon.tech")) {
    url.hostname = url.hostname.replace(/-pooler(?=\.)/u, "");
  }
  return url.toString();
}

function adminConnectionString(base: string): string {
  const url = new URL(base);
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.delete("schema");
  url.searchParams.delete("options");
  return url.toString();
}

async function loadLocalEnvironment(): Promise<Record<string, string>> {
  const values: Record<string, string> = {};
  for (const file of [".env", ".env.local"]) {
    try {
      Object.assign(values, dotenv.parse(await readFile(resolve(file))));
    } catch {
      // The project can legitimately omit one of the local env files.
    }
  }
  return values;
}

async function runCommand(
  command: string,
  args: string[],
  environment: NodeJS.ProcessEnv,
): Promise<void> {
  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: process.cwd(),
      env: environment,
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    const append = (chunk: Buffer) => {
      output = `${output}${chunk.toString("utf8")}`.slice(-12_000);
    };
    child.stdout?.on("data", append);
    child.stderr?.on("data", append);
    const timeout = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`${command} zaman aşımına uğradı.`));
    }, COMMAND_TIMEOUT_MS);
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      if (code === 0) resolvePromise();
      else reject(new Error(`${command} ${code} koduyla kapandı.\n${output}`));
    });
  });
}

async function availablePort(): Promise<number> {
  return new Promise((resolvePromise, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      assert(address && typeof address === "object", "Boş yerel port bulunamadı.");
      const port = address.port;
      server.close((error) => (error ? reject(error) : resolvePromise(port)));
    });
  });
}

function startDevServer(port: number, environment: NodeJS.ProcessEnv): {
  child: ChildProcess;
  logs: () => string;
} {
  const child = spawn(
    process.execPath,
    [resolve("node_modules/next/dist/bin/next"), "dev", "--webpack", "-H", "127.0.0.1", "-p", String(port)],
    {
      cwd: process.cwd(),
      env: environment,
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let output = "";
  const append = (chunk: Buffer) => {
    output = `${output}${chunk.toString("utf8")}`.slice(-30_000);
  };
  child.stdout?.on("data", append);
  child.stderr?.on("data", append);
  return { child, logs: () => output };
}

async function stopDevServer(child: ChildProcess | null): Promise<void> {
  if (!child || child.exitCode !== null) return;
  child.kill("SIGTERM");
  await new Promise<void>((resolvePromise) => {
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
      resolvePromise();
    }, 5_000);
    child.once("exit", () => {
      clearTimeout(timeout);
      resolvePromise();
    });
  });
}

async function waitForHealth(baseUrl: string, logs: () => string): Promise<void> {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/api/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(2_000),
      });
      if (response.status === 200) return;
    } catch {
      // Continue until the concrete health boundary is ready or the deadline is reached.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 250));
  }
  throw new Error(`Yerel uygulama hazır olmadı.\n${logs()}`);
}

function createUsers(): PilotUser[] {
  return Array.from({ length: USER_COUNT }, (_, index) => ({
    id: `pilot-user-${String(index + 1).padStart(2, "0")}`,
    index,
    universityIndex: Math.floor(index / 5),
  }));
}

async function seedPilotIdentities(prisma: PrismaClient, users: PilotUser[]) {
  const featured = await prisma.university.findMany({
    where: { externalId: { in: [...FEATURED_EXTERNAL_IDS] } },
    select: { id: true, externalId: true, name: true, slug: true },
  });
  const featuredByExternalId = new Map(featured.map((item) => [item.externalId, item]));
  const fourth = await prisma.university.findFirst({
    where: { externalId: { notIn: [...FEATURED_EXTERNAL_IDS] } },
    orderBy: { externalId: "asc" },
    select: { id: true, externalId: true, name: true, slug: true },
  });
  const universities = [
    ...FEATURED_EXTERNAL_IDS.map((externalId) => featuredByExternalId.get(externalId)),
    fourth,
  ];
  assert(universities.every(Boolean), "Pilot için dört üniversite bulunamadı.");
  const campuses = universities as Array<NonNullable<(typeof universities)[number]>>;

  const now = new Date();
  await prisma.user.createMany({
    data: users.map((user) => ({
      id: user.id,
      name: `Pilot Öğrenci ${String(user.index + 1).padStart(2, "0")}`,
      email: `${user.id}@example.test`,
      emailVerified: now,
      headline: "Kampüsüm izole pilot kullanıcısı",
      faculty: "Mühendislik Fakültesi",
      department: "Bilgisayar Mühendisliği",
      graduationYear: 2030,
      skills: ["TypeScript", "Takım çalışması"],
      universityId: user.index === USER_COUNT - 1 ? null : campuses[user.universityIndex].id,
      onboardingCompletedAt: user.index === USER_COUNT - 1 ? null : now,
      termsAcceptedAt: user.index === USER_COUNT - 1 ? null : now,
      privacyAcceptedAt: user.index === USER_COUNT - 1 ? null : now,
      termsVersion: user.index === USER_COUNT - 1 ? null : TERMS_VERSION,
      privacyVersion: user.index === USER_COUNT - 1 ? null : PRIVACY_VERSION,
    })),
  });

  await prisma.userVerification.createMany({
    data: users.slice(0, -1).flatMap((user) => [
      {
        userId: user.id,
        type: "LINKEDIN_ACCOUNT" as const,
        issuer: "LINKEDIN",
        status: "VERIFIED" as const,
        verifiedAt: now,
      },
      {
        userId: user.id,
        type: "SELF_DECLARED_UNIVERSITY" as const,
        issuer: "KAMPUSUM",
        status: "VERIFIED" as const,
        verifiedAt: now,
      },
    ]),
  });

  return campuses;
}

async function runApiPilot(options: {
  baseUrl: string;
  secret: string;
  prisma: PrismaClient;
  users: PilotUser[];
  campuses: Array<{ id: string; externalId: number | null }>;
}) {
  const { baseUrl, secret, prisma, users, campuses } = options;
  let requestCount = 0;
  const durations: number[] = [];

  const request = async (
    userId: string,
    path: string,
    init: { method?: string; body?: JsonRecord; expected?: number } = {},
  ): Promise<ApiResult> => {
    const startedAt = performance.now();
    const response = await fetch(`${baseUrl}${path}`, {
      method: init.method ?? "GET",
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Accept: path.startsWith("/api/") ? "application/json" : "text/html",
        "Content-Type": "application/json",
        Origin: baseUrl,
        "X-Kampusum-E2E-User": userId,
        "X-Kampusum-E2E-Secret": secret,
      },
    });
    const text = await response.text();
    let body: JsonRecord = {};
    if (response.headers.get("content-type")?.includes("application/json")) {
      body = asRecord(JSON.parse(text) as unknown, `${path} yanıtı`);
    } else {
      body = { html: text };
    }
    requestCount += 1;
    durations.push(Math.round(performance.now() - startedAt));
    const expected = init.expected ?? 200;
    assert(
      response.status === expected,
      `${userId} ${init.method ?? "GET"} ${path}: ${expected} yerine ${response.status} (${String(body.error ?? "hata ayrıntısı yok")})`,
    );
    return { status: response.status, body, durationMs: durations.at(-1) ?? 0 };
  };

  const lastUser = users.at(-1);
  assert(lastUser && campuses[3].externalId, "Onboarding pilot verisi eksik.");
  await request(lastUser.id, "/api/onboarding", {
    method: "POST",
    expected: 200,
    body: {
      universityExternalId: campuses[3].externalId,
      campusRole: "STUDENT",
      faculty: "Mühendislik Fakültesi",
      department: "Bilgisayar Mühendisliği",
      graduationYear: 2030,
      termsAccepted: true,
      privacyAccepted: true,
    },
  });

  const postResults = await Promise.all(
    users.map((user) =>
      request(user.id, "/api/posts", {
        method: "POST",
        expected: 201,
        body: {
          content: `${user.id} için gerçek API üzerinden kampüs paylaşımı.`,
          type: user.index % 3 === 0 ? "QUESTION" : "UPDATE",
          tags: ["pilot", `kampus-${user.universityIndex + 1}`],
        },
      }),
    ),
  );
  const posts = postResults.map((result) => ({ id: requiredString(dataRecord(result.body, "post").id, "post id") }));

  await Promise.all(
    users.map((user) =>
      request(user.id, "/api/schedule", {
        method: "POST",
        expected: 201,
        body: {
          title: "Pilot dersi",
          code: "KMP101",
          location: "A Blok 101",
          startsAt: "2030-03-15T09:00:00.000Z",
          endsAt: "2030-03-15T10:00:00.000Z",
          kind: "CLASS",
          accent: "blue",
        },
      }),
    ),
  );

  await Promise.all(
    users.map((user) =>
      request(user.id, "/api/resources", {
        method: "POST",
        expected: 201,
        body: {
          title: `${user.id} açık kaynak rehberi`,
          description: "Telif hakkı kullanıcı tarafından doğrulanmış bağlantı kaynağı.",
          courseCode: "KMP101",
          category: "LINK",
          url: "https://education.github.com/pack",
          tags: ["pilot"],
          rightsConfirmed: true,
        },
      }),
    ),
  );

  const campusLeaders = [0, 5, 10, 15].map((index) => users[index]);
  const eventResults = await Promise.all(
    campusLeaders.map((user, campusIndex) =>
      request(user.id, "/api/events", {
        method: "POST",
        expected: 201,
        body: {
          title: `Pilot Kampüs ${campusIndex + 1} Kariyer Günü`,
          description: "Öğrencilerin staj ve kariyer fırsatlarını konuşacağı doğrulama etkinliği.",
          organizer: "Pilot Öğrenci Topluluğu",
          category: "Kariyer",
          location: "Merkez Konferans Salonu",
          startsAt: "2030-04-20T10:00:00.000Z",
          endsAt: "2030-04-20T12:00:00.000Z",
          capacity: 100,
          coverColor: "blue",
          tags: ["kariyer", "pilot"],
        },
      }),
    ),
  );
  const events = eventResults.map((result) => ({ id: requiredString(dataRecord(result.body, "event").id, "event id") }));

  const communityResults = await Promise.all(
    campusLeaders.map((user, campusIndex) =>
      request(user.id, "/api/communities", {
        method: "POST",
        expected: 201,
        body: {
          name: `Pilot Kampüs ${campusIndex + 1} Teknoloji Topluluğu`,
          description: "Kampüs içindeki açık teknoloji çalışmalarını bir araya getiren pilot topluluk.",
          category: "Teknoloji",
          coverColor: "mint",
        },
      }),
    ),
  );
  const communities = communityResults.map((result) => ({ id: requiredString(dataRecord(result.body, "community").id, "community id") }));

  await Promise.all(
    users.map((user) => request(user.id, `/api/events/${events[user.universityIndex].id}/rsvp`, { method: "PUT" })),
  );
  await Promise.all(
    users
      .filter((user) => user.index % 5 !== 0)
      .map((user) => request(user.id, `/api/communities/${communities[user.universityIndex].id}/membership`, { method: "PUT" })),
  );
  await Promise.all(
    users.map((user) => {
      const campusStart = user.universityIndex * 5;
      const peerIndex = campusStart + ((user.index - campusStart + 1) % 5);
      return request(user.id, `/api/posts/${posts[peerIndex].id}/like`, { method: "PUT" });
    }),
  );
  await Promise.all(
    users.map((user) => {
      const campusStart = user.universityIndex * 5;
      const peerIndex = campusStart + ((user.index - campusStart + 1) % 5);
      return request(user.id, `/api/posts/${posts[peerIndex].id}/replies`, {
        method: "POST",
        expected: 201,
        body: { content: `${user.id} birleşik pilot yanıtı.` },
      });
    }),
  );

  const connections: ConnectionEntity[] = [];
  for (const campusStart of [0, 5, 10, 15]) {
    for (const [senderOffset, recipientOffset] of [[0, 1], [2, 3]] as const) {
      const sender = users[campusStart + senderOffset];
      const recipient = users[campusStart + recipientOffset];
      const created = await request(sender.id, "/api/connections", {
        method: "POST",
        expected: 201,
        body: { userId: recipient.id },
      });
      const connectionId = requiredString(dataRecord(created.body, "connection").id, "connection id");
      const accepted = await request(recipient.id, `/api/connections/${connectionId}`, {
        method: "PATCH",
        body: { action: "ACCEPT" },
      });
      const conversationId = requiredString(dataRecord(accepted.body, "accepted connection").conversationId, "conversation id");
      await request(sender.id, `/api/conversations/${conversationId}/messages`, {
        method: "POST",
        expected: 201,
        body: { body: `${sender.id} tarafından güvenli pilot mesajı.` },
      });
      const messages = await request(recipient.id, `/api/conversations/${conversationId}/messages`);
      const messageRows = messages.body.data;
      assert(Array.isArray(messageRows) && messageRows.length === 1, "Mesaj alıcıya ulaşmadı.");
      connections.push({ id: connectionId, conversationId });
    }
  }

  await request(users[0].id, `/api/posts/${posts[5].id}/like`, { method: "PUT", expected: 404 });
  await request(users[0].id, "/api/connections", {
    method: "POST",
    expected: 404,
    body: { userId: users[5].id },
  });
  await request(users[0].id, `/api/communities/${communities[1].id}/membership`, { method: "PUT", expected: 404 });
  await request(users[0].id, `/api/events/${events[1].id}/rsvp`, { method: "PUT", expected: 404 });

  for (const page of ["/dashboard", "/akis", "/etkinlikler", "/topluluklar", "/kaynaklar", "/baglantilar", "/mesajlar"]) {
    const pageResult = await request(users[0].id, page);
    const html = pageResult.body.html;
    assert(typeof html === "string" && html.includes("Kamp"), `${page} dolu HTML üretmedi.`);
  }

  const reportResult = await request(users[15].id, "/api/report", {
    method: "POST",
    expected: 201,
    body: {
      subjectType: "POST",
      subjectId: posts[19].id,
      reason: "SPAM",
      details: "Hesap silme sonrasında kanıtın kalıcılığını doğrulayan izole pilot.",
    },
  });
  const reportId = requiredString(dataRecord(reportResult.body, "report").id, "report id");

  await request(users[19].id, "/api/profile", { method: "DELETE", expected: 202 });
  const cronResponse = await fetch(`${baseUrl}/api/cron/process-jobs`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store",
  });
  assert(cronResponse.status === 200, `Hesap silme cron'u ${cronResponse.status} döndürdü.`);
  requestCount += 1;

  const [deletedUser, deletedPost, evidence, universityCount, globalGuideCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: users[19].id }, select: { accountStatus: true, universityId: true } }),
    prisma.post.findUnique({ where: { id: posts[19].id }, select: { id: true } }),
    prisma.reportEvidence.findUnique({ where: { reportId }, select: { snapshot: true, contentHash: true } }),
    prisma.university.count(),
    prisma.resource.count({ where: { scope: "GLOBAL", status: "ACTIVE" } }),
  ]);
  assert(deletedUser?.accountStatus === "DELETED" && deletedUser.universityId === null, "Hesap silme tamamlanmadı.");
  assert(deletedPost === null, "Silinen hesabın gönderisi temizlenmedi.");
  assert(evidence?.contentHash && JSON.stringify(evidence.snapshot).includes(users[19].id), "Şikâyet kanıtı korunmadı.");
  assert(universityCount === 227, `227 üniversite beklenirken ${universityCount} bulundu.`);
  assert(globalGuideCount >= 3, "Global başlangıç rehberleri eksik.");

  const communitiesWithCounts = await prisma.community.findMany({
    where: { id: { in: communities.map((community) => community.id) } },
    select: { id: true, memberCount: true, _count: { select: { members: true } } },
  });
  for (const community of communitiesWithCounts) {
    assert(
      community.memberCount === community._count.members,
      `Topluluk üye sayacı tutarsız: ${community.id} (${community.memberCount}/${community._count.members})`,
    );
  }
  const postsWithCounts = await prisma.post.findMany({
    where: { id: { in: posts.slice(0, 19).map((post) => post.id) } },
    select: { id: true, likeCount: true, replyCount: true, _count: { select: { likes: true, replies: true } } },
  });
  for (const post of postsWithCounts) {
    assert(post.likeCount === post._count.likes, `Gönderi beğeni sayacı tutarsız: ${post.id}`);
    assert(post.replyCount === post._count.replies, `Gönderi yanıt sayacı tutarsız: ${post.id}`);
  }

  const sortedDurations = [...durations].sort((left, right) => left - right);
  const p95Index = Math.max(0, Math.ceil(sortedDurations.length * 0.95) - 1);
  return {
    requestCount,
    connectionCount: connections.length,
    universityCount,
    globalGuideCount,
    p95Ms: sortedDurations[p95Index] ?? 0,
    maxMs: sortedDurations.at(-1) ?? 0,
  };
}

export async function main(): Promise<number> {
  const localEnvironment = await loadLocalEnvironment();
  const baseDatabaseUrl = localEnvironment.DATABASE_URL;
  assert(baseDatabaseUrl, "İzole pilot için .env.local DATABASE_URL gerekli.");
  const parsedDatabaseUrl = new URL(baseDatabaseUrl);
  assert(
    parsedDatabaseUrl.hostname.endsWith(".neon.tech") || ["localhost", "127.0.0.1"].includes(parsedDatabaseUrl.hostname),
    "Pilot yalnızca Neon veya yerel PostgreSQL üzerinde çalışabilir.",
  );

  // Neon'un havuzlu ucu startup `options` parametresini kabul etmez. Pilot,
  // production bağlantısını değiştirmeden aynı ücretsiz veritabanının doğrudan
  // ucunda geçici bir PostgreSQL şeması kullanır.
  const directDatabaseUrl = directDatabaseConnectionString(baseDatabaseUrl);

  const schema = `pilot_${new Date().toISOString().slice(0, 10).replaceAll("-", "")}_${randomBytes(4).toString("hex")}`;
  const secret = randomBytes(32).toString("hex");
  const migrationUrl = withPilotSchema(directDatabaseUrl, schema);
  const runtimeUrl = withPilotSchema(directDatabaseUrl, schema);
  const admin = new pg.Client({ connectionString: adminConnectionString(directDatabaseUrl) });
  let prisma: PrismaClient | null = null;
  let devServer: ChildProcess | null = null;
  let serverLogs = () => "";

  console.log("Kampüsüm izole ve giriş yapılmış kullanıcı pilotu");
  console.log("[1/5] Geçici Neon şeması hazırlanıyor...");
  await admin.connect();
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
    const childEnvironment: NodeJS.ProcessEnv = {
      ...process.env,
      DATABASE_URL: runtimeUrl,
      E2E_TEST_AUTH: "true",
      E2E_TEST_SECRET: secret,
      E2E_TEST_SCHEMA: schema,
      ALLOW_DEMO_MODE: "false",
      AUTH_LINKEDIN_ID: "",
      AUTH_LINKEDIN_SECRET: "",
      R2_ACCOUNT_ID: "",
      R2_ACCESS_KEY_ID: "",
      R2_SECRET_ACCESS_KEY: "",
      CRON_SECRET: secret,
    };

    console.log("[2/5] Migration ve gerçek başlangıç verileri yükleniyor...");
    await runCommand(process.execPath, [resolve("node_modules/prisma/build/index.js"), "migrate", "deploy"], {
      ...childEnvironment,
      DATABASE_URL: migrationUrl,
      PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1",
    });
    await runCommand(process.execPath, [resolve("node_modules/tsx/dist/cli.mjs"), "prisma/seed.ts"], childEnvironment);

    prisma = new PrismaClient({
      adapter: new PrismaPg(
        { connectionString: normalizePostgresConnectionString(runtimeUrl) },
        { schema: postgresSchemaFromConnectionString(runtimeUrl) },
      ),
    });
    const users = createUsers();
    const campuses = await seedPilotIdentities(prisma, users);

    console.log("[3/5] Yerel Next.js uygulaması izole veritabanıyla başlatılıyor...");
    const port = await availablePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const started = startDevServer(port, {
      ...childEnvironment,
      AUTH_URL: baseUrl,
      NEXT_PUBLIC_APP_URL: baseUrl,
    });
    devServer = started.child;
    serverLogs = started.logs;
    await waitForHealth(baseUrl, serverLogs);

    console.log("[4/5] 20 kullanıcıyla gerçek API ve veri akışları çalıştırılıyor...");
    const report = await runApiPilot({ baseUrl, secret, prisma, users, campuses });
    const errorLogs = serverLogs()
      .split(/\r?\n/u)
      .filter((line) => /\b(error|failed|fatal|panic)\b/iu.test(line));
    assert(errorLogs.length === 0, `Sunucu hata kaydı üretti:\n${errorLogs.slice(-10).join("\n")}`);

    console.log("[5/5] İzole veri ve sayaç tutarlılığı doğrulandı.");
    console.log(
      `\n[PASS] ${USER_COUNT} kullanıcı · ${report.requestCount} gerçek HTTP isteği · ${report.connectionCount} mesajlaşma bağlantısı` +
        `\n[PASS] ${report.universityCount} üniversite · ${report.globalGuideCount} global rehber · kampüsler arası erişim engelli` +
        `\n[PASS] Şikâyet snapshot'ı hesap silme sonrasında korundu` +
        `\nSüreler: P95 ${report.p95Ms} ms · Maksimum ${report.maxMs} ms`,
    );
    return 0;
  } finally {
    await stopDevServer(devServer);
    if (prisma) await prisma.$disconnect();
    await admin.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    const remaining = await admin.query("SELECT to_regnamespace($1) AS schema", [schema]);
    assert(remaining.rows[0]?.schema === null, "Geçici pilot şeması temizlenemedi.");
    await admin.end();
    console.log("[CLEAN] Geçici Neon şeması tamamen silindi; production verisi değişmedi.");
  }
}

const scriptPath = process.argv[1] ? resolve(process.argv[1]).toLowerCase() : "";
const modulePath = resolve(fileURLToPath(import.meta.url)).toLowerCase();

if (scriptPath === modulePath) {
  main()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error: unknown) => {
      console.error(`[FAIL] ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    });
}
