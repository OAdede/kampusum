export const DEMO_STUDENT_ACCOUNT_IDS = ["sdu", "odtu"] as const;

export type DemoStudentAccountId = (typeof DEMO_STUDENT_ACCOUNT_IDS)[number];

export interface DemoStudentDefinition {
  id: DemoStudentAccountId;
  email: string;
  name: string;
  universityExternalId: number;
  universityShortName: string;
  faculty: string;
  department: string;
  graduationYear: number;
  headline: string;
  bio: string;
  skills: readonly string[];
  passwordHashEnvironmentKey: string;
}

export const DEMO_STUDENTS: Record<DemoStudentAccountId, DemoStudentDefinition> = {
  sdu: {
    id: "sdu",
    email: "elif.yilmaz.demo@kampusum.invalid",
    name: "Elif Yılmaz · Tanıtım",
    universityExternalId: 124902,
    universityShortName: "Süleyman Demirel Üniversitesi",
    faculty: "Mühendislik ve Doğa Bilimleri Fakültesi",
    department: "Bilgisayar Mühendisliği",
    graduationYear: 2027,
    headline: "Bilgisayar mühendisliği öğrencisi · Tanıtım hesabı",
    bio: "Kampüs etkinliklerini, öğrenci topluluklarını ve yazılım projelerini takip eden tanıtım öğrencisi.",
    skills: ["TypeScript", "Yapay zekâ", "UI/UX"],
    passwordHashEnvironmentKey: "DEMO_STUDENT_SDU_PASSWORD_HASH",
  },
  odtu: {
    id: "odtu",
    email: "mert.kaya.demo@kampusum.invalid",
    name: "Mert Kaya · Tanıtım",
    universityExternalId: 122571,
    universityShortName: "Orta Doğu Teknik Üniversitesi",
    faculty: "Mühendislik Fakültesi",
    department: "Endüstri Mühendisliği",
    graduationYear: 2028,
    headline: "Endüstri mühendisliği öğrencisi · Tanıtım hesabı",
    bio: "Kariyer fırsatlarını, kampüs topluluklarını ve ortak çalışma etkinliklerini keşfeden tanıtım öğrencisi.",
    skills: ["Veri analizi", "Girişimcilik", "Proje yönetimi"],
    passwordHashEnvironmentKey: "DEMO_STUDENT_ODTU_PASSWORD_HASH",
  },
};

const demoStudentEmails = new Set(
  Object.values(DEMO_STUDENTS).map((account) => account.email.toLocaleLowerCase("en-US")),
);

export function isDemoStudentEmail(email: string | null | undefined): boolean {
  return Boolean(email && demoStudentEmails.has(email.toLocaleLowerCase("en-US")));
}
