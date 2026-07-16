export const SYSTEM_EDITOR_USER_ID = "system-kampusum-editor";

export const globalStarterPosts = [
  {
    sourceKey: "global-welcome-v1",
    type: "ANNOUNCEMENT" as const,
    content: "Kampüsüm'e hoş geldin. Yerel akış kendi üniversitendeki paylaşımları, Tüm Kampüsler içerikleri ise bütün üniversitelilere yararlı rehberleri ve fırsatları gösterir.",
    tags: ["Kampüsüm", "Başlangıç"],
    sourceName: "Kampüsüm Ekibi",
    sourceUrl: "/gizlilik",
  },
  {
    sourceKey: "global-safety-v1",
    type: "ANNOUNCEMENT" as const,
    content: "Profilindeki üniversite bilgisi kullanıcı beyanına dayanır. LinkedIn hesabının bağlı olması öğrencilik durumunu doğrulamaz; güven rozetlerinin anlamını profil üzerinde açıkça görebilirsin.",
    tags: ["Güvenlik", "Şeffaflık"],
    sourceName: "Kampüsüm Ekibi",
    sourceUrl: "/topluluk-kurallari",
  },
] as const;

export const globalStarterResources = [
  {
    sourceKey: "global-github-student-pack",
    title: "GitHub Student Developer Pack Alım Rehberi",
    description: "Öğrenci uygunluğunu doğrulama, başvuru ve paketteki geliştirici araçlarına erişim için resmî GitHub Education sayfası.",
    url: "https://education.github.com/pack",
    tags: ["Yazılım", "Öğrenci araçları"],
    sourceName: "GitHub Education",
  },
  {
    sourceKey: "global-europass-cv",
    title: "Üniversiteliler için Etkili CV Hazırlama",
    description: "Staj ve iş başvurularında kullanılabilecek, adım adım yönlendirme sunan resmî Europass CV hazırlama aracı.",
    url: "https://europa.eu/europass/en/create-europass-cv",
    tags: ["Kariyer", "CV"],
    sourceName: "European Union",
  },
  {
    sourceKey: "global-erasmus-guide",
    title: "Erasmus+ Başvuru Süreci Adımları",
    description: "Erasmus+ fırsatları, uygunluk koşulları ve başvuru çerçevesi için güncel resmî program rehberi.",
    url: "https://erasmus-plus.ec.europa.eu/programme-guide/erasmusplus-programme-guide",
    tags: ["Erasmus", "Yurt dışı"],
    sourceName: "European Commission",
  },
  {
    sourceKey: "global-national-internship-programme",
    title: "Ulusal Staj Programı Başvuru Merkezi",
    description: "Kamu kurumları ve gönüllü özel sektör işverenlerindeki staj fırsatlarını takip etmek ve başvuru adımlarına ulaşmak için resmî Kariyer Kapısı.",
    url: "https://kariyerkapisi.cbiko.gov.tr/",
    tags: ["Staj", "Kariyer"],
    sourceName: "T.C. Cumhurbaşkanlığı İnsan Kaynakları Ofisi",
  },
  {
    sourceKey: "global-tubitak-2209a",
    title: "TÜBİTAK 2209-A Öğrenci Araştırma Desteği",
    description: "Ön lisans ve lisans öğrencilerinin akademik danışman eşliğinde hazırladığı araştırma projelerine yönelik resmî program koşulları ve başvuru bilgileri.",
    url: "https://tubitak.gov.tr/tr/burslar/lisans-onlisans/destek-programlari/2209-universite-ogrencileri-arastirma-projeleri-destekleme-programi",
    tags: ["Araştırma", "Proje desteği"],
    sourceName: "TÜBİTAK",
  },
  {
    sourceKey: "global-european-solidarity-corps",
    title: "Avrupa Dayanışma Programı Fırsatları",
    description: "Avrupa'daki gönüllülük, dayanışma ve gençlik projelerini doğrudan Avrupa Gençlik Portalı üzerinden inceleyebileceğin resmî fırsat merkezi.",
    url: "https://youth.europa.eu/solidarity/",
    tags: ["Gönüllülük", "Yurt dışı"],
    sourceName: "European Youth Portal",
  },
] as const;
