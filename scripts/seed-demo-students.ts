import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEMO_STUDENT_ACCOUNT_IDS, DEMO_STUDENTS } from "../src/lib/demo-students";
import { normalizePostgresConnectionString, postgresSchemaFromConnectionString } from "../src/lib/database-url";
import { PRIVACY_VERSION, TERMS_VERSION } from "../src/lib/policies";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed demo students.");

const prisma = new PrismaClient({
  adapter: new PrismaPg(
    { connectionString: normalizePostgresConnectionString(connectionString) },
    { schema: postgresSchemaFromConnectionString(connectionString) },
  ),
});

async function main() {
  const now = new Date();
  for (const accountId of DEMO_STUDENT_ACCOUNT_IDS) {
    const account = DEMO_STUDENTS[accountId];
    const university = await prisma.university.findUnique({
      where: { externalId: account.universityExternalId },
      select: { id: true, name: true },
    });
    if (!university) throw new Error(`University ${account.universityExternalId} is missing.`);

    const profile = {
      name: account.name,
      image: null,
      headline: account.headline,
      faculty: account.faculty,
      department: account.department,
      graduationYear: account.graduationYear,
      bio: account.bio,
      portfolioUrl: "",
      skills: [...account.skills],
      universityId: university.id,
    };
    const initialAccess = {
      role: "STUDENT" as const,
      campusRole: "STUDENT" as const,
      campusMembershipStatus: "SELF_DECLARED" as const,
      accountStatus: "ACTIVE" as const,
      suspendedAt: null,
      suspensionReason: null,
      deletedAt: null,
      onboardingCompletedAt: now,
      termsAcceptedAt: now,
      privacyAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
    };

    const user = await prisma.user.upsert({
      where: { email: account.email },
      create: { email: account.email, ...profile, ...initialAccess },
      update: profile,
      select: { id: true, name: true },
    });
    console.log(`Ready: ${user.name} (${university.name}) [${user.id}]`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
