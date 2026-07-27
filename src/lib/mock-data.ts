export interface Viewer {
  id: string;
  name: string;
  email: string;
  academicEmail: string;
  academicEmailVerifiedAt: string | null;
  image?: string | null;
  initials: string;
  headline: string;
  faculty: string;
  department: string;
  graduationYear: number | null;
  year: string;
  bio: string;
  portfolioUrl: string;
  skills: string[];
  campusRole: "STUDENT" | "GRADUATE" | "STAFF";
  campusMembershipStatus: "SELF_DECLARED" | "ACADEMIC_EMAIL_VERIFIED" | "INSTITUTION_VERIFIED";
  systemRole: "STUDENT" | "MODERATOR" | "ADMIN";
  accountStatus: "ACTIVE" | "SUSPENDED" | "DELETION_PENDING" | "DELETED";
  suspensionReason?: string | null;
  onboardingCompleted: boolean;
  linkedInConnected: boolean;
  isDemoStudent: boolean;
  adminPreview?: {
    actorId: string;
    actorName: string;
  } | null;
  university: {
    id: string;
    name: string;
    slug: string;
    location?: string | null;
  } | null;
}

export interface ScheduleEntry {
  id: string;
  time: string;
  endTime: string;
  title: string;
  code?: string;
  location: string;
  kind: "Ders" | "Laboratuvar" | "Etkinlik" | "Teslim";
  accent: "blue" | "mint" | "saffron" | "coral";
  current?: boolean;
}

export interface FeedPost {
  id: string;
  authorId?: string;
  author: string;
  initials: string;
  role: string;
  time: string;
  content: string;
  tags: string[];
  likes: number;
  replies: number;
  tone: "blue" | "mint" | "saffron" | "coral" | "violet";
  kind?: "Duyuru" | "Soru" | "Kaynak";
  imageUrl?: string;
  canManage?: boolean;
  membershipStatus?: Viewer["campusMembershipStatus"];
  scope?: "LOCAL" | "GLOBAL";
}

export interface CampusEvent {
  id: string;
  createdById?: string;
  day: string;
  month: string;
  title: string;
  organizer: string;
  time: string;
  location: string;
  category: string;
  attendeeCount: number;
  capacity: number | null;
  accent: "blue" | "mint" | "saffron" | "coral" | "violet";
  description?: string;
  startsAt?: string;
  endsAt?: string | null;
  cancelled?: boolean;
  canManage?: boolean;
  scope?: "LOCAL" | "GLOBAL";
}

export interface Community {
  id: string;
  createdById?: string;
  name: string;
  description: string;
  category: string;
  members: number;
  accent: "blue" | "mint" | "saffron" | "coral" | "violet";
  initials: string;
  canManage?: boolean;
}

export interface ResourceItem {
  id: string;
  ownerId?: string;
  title: string;
  description: string;
  courseCode: string;
  category: "Ders notu" | "Sunum" | "Çıkmış soru" | "Bağlantı";
  author: string;
  time: string;
  fileType: string;
  downloads: number;
  tags: string[];
  url?: string;
  rawCategory?: "NOTE" | "SLIDE" | "EXAM" | "BOOK" | "LINK" | "OTHER";
  canManage?: boolean;
  scope?: "LOCAL" | "GLOBAL";
}

export interface CampusNotification {
  id: string;
  type: "POST_LIKE" | "POST_REPLY" | "EVENT_UPDATED" | "EVENT_CANCELLED" | "MODERATION" | "SYSTEM" | "CONNECTION_REQUEST" | "CONNECTION_ACCEPTED" | "NEW_MESSAGE";
  title: string;
  body: string;
  href?: string;
  read: boolean;
  time: string;
}

export const demoViewer: Viewer = {
  id: "demo-student",
  name: "Deniz Yılmaz",
  email: "deniz.yilmaz@ogr.universite.edu.tr",
  academicEmail: "",
  academicEmailVerifiedAt: null,
  initials: "DY",
  headline: "Yazılım mühendisliği öğrencisi",
  faculty: "Mühendislik ve Doğa Bilimleri Fakültesi",
  department: "Bilgisayar Mühendisliği",
  graduationYear: 2027,
  year: "3. sınıf",
  bio: "Web teknolojileri ve yapay zekâ alanında ürün geliştiriyorum. Kampüs içi açık kaynak projelerinde ekip arıyorum; özellikle Next.js, TypeScript ve kullanıcı deneyimi üzerine çalışıyorum.",
  portfolioUrl: "",
  skills: ["Next.js", "TypeScript", "Prisma", "UI/UX", "Yapay zekâ", "Açık kaynak"],
  campusRole: "STUDENT",
  campusMembershipStatus: "SELF_DECLARED",
  systemRole: "STUDENT",
  accountStatus: "ACTIVE",
  suspensionReason: null,
  onboardingCompleted: true,
  linkedInConnected: false,
  isDemoStudent: false,
  university: {
    id: "demo-university",
    name: "Örnek Üniversite",
    slug: "ornek-universite",
    location: "Tanıtım kampüsü",
  },
};

export const scheduleEntries: ScheduleEntry[] = [
  {
    id: "schedule-1",
    time: "09:30",
    endTime: "10:20",
    title: "Yapay Zekâ",
    code: "BIL-312",
    location: "E9 · 204",
    kind: "Ders",
    accent: "blue",
    current: true,
  },
  {
    id: "schedule-2",
    time: "11:30",
    endTime: "13:10",
    title: "Web Programlama Lab",
    code: "BIL-326",
    location: "Lab 3",
    kind: "Laboratuvar",
    accent: "mint",
  },
  {
    id: "schedule-3",
    time: "15:00",
    endTime: "16:00",
    title: "Staj buluşması",
    location: "Teknokent · Salon A",
    kind: "Etkinlik",
    accent: "saffron",
  },
  {
    id: "schedule-4",
    time: "23:59",
    endTime: "23:59",
    title: "Veri Madenciliği ödevi",
    code: "BIL-318",
    location: "ÖYS",
    kind: "Teslim",
    accent: "coral",
  },
];

export const feedPosts: FeedPost[] = [
  {
    id: "post-1",
    author: "Kariyer Planlama Merkezi",
    initials: "KP",
    role: "Resmî birim",
    time: "18 dk önce",
    content:
      "Yaz dönemi staj programı için şirket–öğrenci buluşmaları yarın Teknokent Salon A’da. CV kontrol masası 14.30’da açılacak.",
    tags: ["staj", "kariyer"],
    likes: 86,
    replies: 12,
    tone: "blue",
    kind: "Duyuru",
  },
  {
    id: "post-2",
    author: "Ece Akın",
    initials: "EA",
    role: "Bilgisayar Müh. · 4. sınıf",
    time: "42 dk önce",
    content:
      "BIL-312 için hazırladığım sinir ağları özetini ve geçen senenin çalışma sorularını kaynaklara ekledim. Özellikle backpropagation kısmı sınav için iyi tekrar oluyor.",
    tags: ["BIL-312", "ders-notu"],
    likes: 54,
    replies: 7,
    tone: "mint",
    kind: "Kaynak",
  },
  {
    id: "post-3",
    author: "Mert Kaya",
    initials: "MK",
    role: "Elektrik-Elektronik Müh. · 2. sınıf",
    time: "1 sa önce",
    content:
      "Kütüphanenin grup çalışma odalarında bugün priz sorunu yaşayan var mı? Dördüncü kattaki 4B odasını ayırmayı düşünüyoruz.",
    tags: ["kampüs", "kütüphane"],
    likes: 18,
    replies: 9,
    tone: "saffron",
    kind: "Soru",
  },
  {
    id: "post-4",
    author: "Kampüs Dağcılık Topluluğu",
    initials: "DT",
    role: "Öğrenci topluluğu",
    time: "2 sa önce",
    content:
      "Davraz gün doğumu yürüyüşü kayıtları açıldı. İlk kez katılacaklar için perşembe günü ekipman tanışması yapacağız.",
    tags: ["doğa", "topluluk"],
    likes: 112,
    replies: 24,
    tone: "coral",
  },
];

export const campusEvents: CampusEvent[] = [
  {
    id: "event-1",
    day: "14",
    month: "TEM",
    title: "Staj ve kariyer buluşması",
    organizer: "Kariyer Planlama Merkezi",
    time: "15.00–17.30",
    location: "Teknokent · Salon A",
    category: "Kariyer",
    attendeeCount: 184,
    capacity: 240,
    accent: "blue",
  },
  {
    id: "event-2",
    day: "16",
    month: "TEM",
    title: "Açık hava sineması: Interstellar",
    organizer: "Kültür Sanat Topluluğu",
    time: "20.30",
    location: "Doğu Kampüsü Çim Alan",
    category: "Sosyal",
    attendeeCount: 328,
    capacity: 500,
    accent: "violet",
  },
  {
    id: "event-3",
    day: "18",
    month: "TEM",
    title: "Davraz gün doğumu yürüyüşü",
    organizer: "Dağcılık Topluluğu",
    time: "04.45–11.00",
    location: "Kampüs ana kapı buluşma",
    category: "Spor",
    attendeeCount: 42,
    capacity: 60,
    accent: "coral",
  },
  {
    id: "event-4",
    day: "21",
    month: "TEM",
    title: "React ile ürün geliştirme atölyesi",
    organizer: "Yazılım Topluluğu",
    time: "13.00–16.00",
    location: "E9 · Lab 2",
    category: "Teknoloji",
    attendeeCount: 67,
    capacity: 80,
    accent: "mint",
  },
];

export const communities: Community[] = [
  {
    id: "community-1",
    name: "Yazılım ve İnovasyon",
    description: "Açık kaynak, ürün geliştirme ve haftalık kod buluşmaları.",
    category: "Teknoloji",
    members: 1248,
    accent: "blue",
    initials: "Yİ",
  },
  {
    id: "community-2",
    name: "Girişimcilik Topluluğu",
    description: "Fikirden ürüne, ekip bulma ve girişimci buluşmaları.",
    category: "Kariyer",
    members: 836,
    accent: "saffron",
    initials: "GT",
  },
  {
    id: "community-3",
    name: "Dağcılık ve Doğa Sporları",
    description: "Isparta rotaları, kamp eğitimleri ve hafta sonu yürüyüşleri.",
    category: "Spor",
    members: 692,
    accent: "coral",
    initials: "DD",
  },
  {
    id: "community-4",
    name: "Fotoğraf Topluluğu",
    description: "Kampüs hikâyeleri, fotoğraf yürüyüşleri ve sergiler.",
    category: "Sanat",
    members: 514,
    accent: "violet",
    initials: "FT",
  },
  {
    id: "community-5",
    name: "Sürdürülebilir Kampüs",
    description: "Atıksız yaşam, bisiklet ve yeşil kampüs projeleri.",
    category: "Sosyal sorumluluk",
    members: 431,
    accent: "mint",
    initials: "SK",
  },
  {
    id: "community-6",
    name: "Uluslararası Öğrenciler",
    description: "Dil değişimi, şehir rehberi ve kültür buluşmaları.",
    category: "Kültür",
    members: 903,
    accent: "blue",
    initials: "UÖ",
  },
];

export const resourceItems: ResourceItem[] = [
  {
    id: "resource-1",
    title: "Yapay Zekâ — Sinir Ağları Özeti",
    description: "Backpropagation, aktivasyon fonksiyonları ve örnek sorular.",
    courseCode: "BIL-312",
    category: "Ders notu",
    author: "Ece Akın",
    time: "42 dk önce",
    fileType: "PDF · 3,2 MB",
    downloads: 146,
    tags: ["yapay-zeka", "final"],
  },
  {
    id: "resource-2",
    title: "Web Programlama Lab 8",
    description: "Next.js App Router ve Server Component çalışma dosyaları.",
    courseCode: "BIL-326",
    category: "Sunum",
    author: "Arda Demir",
    time: "Dün",
    fileType: "PPTX · 5,8 MB",
    downloads: 89,
    tags: ["nextjs", "lab"],
  },
  {
    id: "resource-3",
    title: "Veri Madenciliği 2025 Final Soruları",
    description: "Önceki yıl finali ve çözüme yönelik kısa notlar.",
    courseCode: "BIL-318",
    category: "Çıkmış soru",
    author: "Mert Kaya",
    time: "2 gün önce",
    fileType: "PDF · 1,1 MB",
    downloads: 218,
    tags: ["veri-madenciligi", "sinav"],
  },
  {
    id: "resource-4",
    title: "Staj başvurusu CV kontrol listesi",
    description: "Kariyer merkezinin teknik staj başvuruları için önerileri.",
    courseCode: "KARİYER",
    category: "Bağlantı",
    author: "Kariyer Planlama Merkezi",
    time: "3 gün önce",
    fileType: "Bağlantı",
    downloads: 362,
    tags: ["staj", "cv"],
    url: "https://www.linkedin.com/jobs/",
  },
];
