import "server-only";

import { demoViewer } from "@/lib/mock-data";
import { getDemoState } from "@/lib/demo-store";
import type { CampusPerson, CampusPersonProfile } from "@/lib/people-types";
import { getPrisma, hasDatabaseConfig } from "@/lib/prisma";
import { getCampusExperienceViewer } from "@/lib/viewer";
import { connectionPairKey } from "@/lib/social-core";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR"))
    .join("");
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase("tr-TR");
}

function sharedSkills(viewerSkills: string[], personSkills: string[]): string[] {
  const viewerSet = new Set(viewerSkills.map(normalize));
  return personSkills.filter((skill) => viewerSet.has(normalize(skill)));
}

export const demoCampusPeople: CampusPerson[] = [
  {
    id: "demo-ece-akin",
    name: "Ece Akın",
    image: null,
    initials: "EA",
    headline: "Yapay zekâ ve veri ürünleri geliştiriyorum",
    faculty: "Mühendislik ve Doğa Bilimleri Fakültesi",
    department: "Bilgisayar Mühendisliği",
    graduationYear: 2026,
    campusRole: "STUDENT",
    campusMembershipStatus: "ACADEMIC_EMAIL_VERIFIED",
    bio: "Makine öğrenmesi, açık kaynak ve öğrenci ekipleriyle ürün geliştirme üzerine çalışıyorum.",
    portfolioUrl: "",
    skills: ["Python", "Yapay zekâ", "Açık kaynak"],
    commonSkills: ["Yapay zekâ", "Açık kaynak"],
    sameDepartment: true,
  },
  {
    id: "demo-mert-kaya",
    name: "Mert Kaya",
    image: null,
    initials: "MK",
    headline: "Gömülü sistemler ve robotik meraklısı",
    faculty: "Mühendislik ve Doğa Bilimleri Fakültesi",
    department: "Elektrik-Elektronik Mühendisliği",
    graduationYear: 2028,
    campusRole: "STUDENT",
    campusMembershipStatus: "SELF_DECLARED",
    bio: "Robotik projeler için yazılım ve elektronik ekip arkadaşları arıyorum.",
    portfolioUrl: "",
    skills: ["C++", "Robotik", "Arduino"],
    commonSkills: [],
    sameDepartment: false,
  },
  {
    id: "demo-arda-demir",
    name: "Arda Demir",
    image: null,
    initials: "AD",
    headline: "Kullanıcı deneyimi odaklı web geliştirici",
    faculty: "Mühendislik ve Doğa Bilimleri Fakültesi",
    department: "Bilgisayar Mühendisliği",
    graduationYear: 2027,
    campusRole: "STUDENT",
    campusMembershipStatus: "SELF_DECLARED",
    bio: "Kampüs projelerinde erişilebilir arayüzler ve tasarım sistemleri geliştiriyorum.",
    portfolioUrl: "",
    skills: ["Next.js", "TypeScript", "UI/UX"],
    commonSkills: ["Next.js", "TypeScript", "UI/UX"],
    sameDepartment: true,
  },
];

function sortPeople(people: CampusPerson[]): CampusPerson[] {
  return people.sort((left, right) => {
    if (left.sameDepartment !== right.sameDepartment) return left.sameDepartment ? -1 : 1;
    if (left.commonSkills.length !== right.commonSkills.length) return right.commonSkills.length - left.commonSkills.length;
    return left.name.localeCompare(right.name, "tr-TR");
  });
}

export async function getCampusPeople(): Promise<CampusPerson[]> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted) return [];
  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    return viewer.id === "demo-student" ? sortPeople([...demoCampusPeople]) : [];
  }

  const users = await getPrisma().user.findMany({
    where: {
      id: { not: viewer.id },
      role: { not: "ADMIN" },
      universityId: viewer.university.id,
      accountStatus: "ACTIVE",
      onboardingCompletedAt: { not: null },
      blocksCreated: { none: { blockedId: viewer.id } },
      blocksReceived: { none: { blockerId: viewer.id } },
    },
    orderBy: { name: "asc" },
    take: 120,
    select: {
      id: true,
      name: true,
      image: true,
      headline: true,
      faculty: true,
      department: true,
      graduationYear: true,
      campusRole: true,
      campusMembershipStatus: true,
      bio: true,
      portfolioUrl: true,
      skills: true,
    },
  });

  return sortPeople(users.map((user) => {
    const name = user.name || "Kampüs kullanıcısı";
    const commonSkills = sharedSkills(viewer.skills, user.skills);
    return {
      id: user.id,
      name,
      image: user.image,
      initials: initials(name),
      headline: user.headline || "Kampüs profilini oluşturuyor",
      faculty: user.faculty || "Fakülte bilgisi eklenmedi",
      department: user.department || "Bölüm bilgisi eklenmedi",
      graduationYear: user.graduationYear,
      campusRole: user.campusRole,
      campusMembershipStatus: user.campusMembershipStatus,
      bio: user.bio || "",
      portfolioUrl: user.portfolioUrl || "",
      skills: user.skills,
      commonSkills,
      sameDepartment: Boolean(viewer.department && user.department && normalize(viewer.department) === normalize(user.department)),
    };
  }));
}

export async function getCampusPersonProfile(userId: string): Promise<CampusPersonProfile | null> {
  const viewer = await getCampusExperienceViewer();
  if (!viewer?.university || !viewer.onboardingCompleted) return null;
  if (viewer.id === userId) return null;

  if (!hasDatabaseConfig() || viewer.id === "demo-student") {
    const person = demoCampusPeople.find((item) => item.id === userId);
    if (!person || viewer.id !== "demo-student") return null;
    const demoConnection = (await getDemoState()).connections.find((item) =>
      [item.requesterId, item.recipientId].includes(viewer.id) && [item.requesterId, item.recipientId].includes(userId),
    );
    return {
      ...person,
      university: { name: demoViewer.university?.name || "Örnek Üniversite", location: demoViewer.university?.location || null },
      stats: { postCount: 2, resourceCount: 1, communityCount: 2, eventCount: 3 },
      connection: demoConnection ? {
        id: demoConnection.id,
        status: demoConnection.status,
        direction: demoConnection.requesterId === viewer.id ? "OUTGOING" : "INCOMING",
        conversationId: demoConnection.conversationId,
      } : null,
    };
  }

  const prisma = getPrisma();
  const [user, connection] = await Promise.all([prisma.user.findFirst({
    where: {
      id: userId,
      role: { not: "ADMIN" },
      universityId: viewer.university.id,
      accountStatus: "ACTIVE",
      onboardingCompletedAt: { not: null },
      blocksCreated: { none: { blockedId: viewer.id } },
      blocksReceived: { none: { blockerId: viewer.id } },
    },
    select: {
      id: true,
      name: true,
      image: true,
      headline: true,
      faculty: true,
      department: true,
      graduationYear: true,
      campusRole: true,
      campusMembershipStatus: true,
      bio: true,
      portfolioUrl: true,
      skills: true,
      university: { select: { name: true, location: true } },
      _count: {
        select: {
          posts: { where: { status: "ACTIVE" } },
          resources: { where: { status: "ACTIVE" } },
          memberships: true,
          eventRsvps: true,
        },
      },
    },
  }), prisma.connection.findUnique({
    where: { pairKey: connectionPairKey(viewer.id, userId) },
    select: { id: true, requesterId: true, status: true, conversation: { select: { id: true } } },
  })]);
  if (!user || !user.university) return null;

  const name = user.name || "Kampüs kullanıcısı";
  return {
    id: user.id,
    name,
    image: user.image,
    initials: initials(name),
    headline: user.headline || "Kampüs profilini oluşturuyor",
    faculty: user.faculty || "Fakülte bilgisi eklenmedi",
    department: user.department || "Bölüm bilgisi eklenmedi",
    graduationYear: user.graduationYear,
    campusRole: user.campusRole,
    campusMembershipStatus: user.campusMembershipStatus,
    bio: user.bio || "",
    portfolioUrl: user.portfolioUrl || "",
    skills: user.skills,
    commonSkills: sharedSkills(viewer.skills, user.skills),
    sameDepartment: Boolean(viewer.department && user.department && normalize(viewer.department) === normalize(user.department)),
    university: user.university,
    stats: {
      postCount: user._count.posts,
      resourceCount: user._count.resources,
      communityCount: user._count.memberships,
      eventCount: user._count.eventRsvps,
    },
    connection: connection ? {
      id: connection.id,
      status: connection.status,
      direction: connection.requesterId === viewer.id ? "OUTGOING" : "INCOMING",
      conversationId: connection.conversation?.id || null,
    } : null,
  };
}
