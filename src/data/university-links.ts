export type OfficialUniversityLink = {
  type: "CATALOG" | "WEBSITE" | "STUDENT_AFFAIRS" | "ACADEMIC_CALENDAR" | "LIBRARY" | "EVENTS" | "MAP" | "OTHER";
  title: string;
  url: string;
  sourceName: string;
};

const universitySpecificLinks: Readonly<Record<number, readonly OfficialUniversityLink[]>> = {
  102738: [
    { type: "WEBSITE", title: "Ankara Üniversitesi", url: "https://www.ankara.edu.tr/", sourceName: "Ankara Üniversitesi" },
  ],
  105322: [
    { type: "WEBSITE", title: "Boğaziçi Üniversitesi", url: "https://bogazici.edu.tr/", sourceName: "Boğaziçi Üniversitesi" },
  ],
  108163: [
    { type: "WEBSITE", title: "Dokuz Eylül Üniversitesi", url: "https://www.deu.edu.tr/", sourceName: "Dokuz Eylül Üniversitesi" },
  ],
  109290: [
    { type: "WEBSITE", title: "Ege Üniversitesi", url: "https://www.ege.edu.tr/", sourceName: "Ege Üniversitesi" },
  ],
  113082: [
    { type: "WEBSITE", title: "Hacettepe Üniversitesi", url: "https://www.hacettepe.edu.tr/", sourceName: "Hacettepe Üniversitesi" },
  ],
  119094: [
    { type: "WEBSITE", title: "Marmara Üniversitesi", url: "https://www.marmara.edu.tr/", sourceName: "Marmara Üniversitesi" },
  ],
  126982: [
    { type: "WEBSITE", title: "Yıldız Teknik Üniversitesi", url: "https://www.yildiz.edu.tr/", sourceName: "Yıldız Teknik Üniversitesi" },
  ],
  133520: [
    { type: "WEBSITE", title: "Gazi Üniversitesi", url: "https://gazi.edu.tr/", sourceName: "Gazi Üniversitesi" },
  ],
  124902: [
    {
      type: "WEBSITE",
      title: "Süleyman Demirel Üniversitesi",
      url: "https://www.sdu.edu.tr/",
      sourceName: "Süleyman Demirel Üniversitesi",
    },
    {
      type: "STUDENT_AFFAIRS",
      title: "Öğrenci İşleri Daire Başkanlığı",
      url: "https://oidb.sdu.edu.tr/",
      sourceName: "Süleyman Demirel Üniversitesi",
    },
    {
      type: "ACADEMIC_CALENDAR",
      title: "Akademik takvim",
      url: "https://oidb.sdu.edu.tr/tr/hizli-erisim/akademik-takvim-15449s.html",
      sourceName: "Süleyman Demirel Üniversitesi",
    },
    {
      type: "LIBRARY",
      title: "Bilgi Merkezi",
      url: "https://kutuphane.sdu.edu.tr/",
      sourceName: "Süleyman Demirel Üniversitesi",
    },
    {
      type: "OTHER",
      title: "Yemekhane ve aylık yemek listesi",
      url: "https://w3.sdu.edu.tr/AnaSayfa/Yemekhane",
      sourceName: "Süleyman Demirel Üniversitesi",
    },
  ],
  122571: [
    {
      type: "WEBSITE",
      title: "Orta Doğu Teknik Üniversitesi",
      url: "https://www.metu.edu.tr/",
      sourceName: "Orta Doğu Teknik Üniversitesi",
    },
    {
      type: "LIBRARY",
      title: "ODTÜ Kütüphanesi",
      url: "https://lib.metu.edu.tr/",
      sourceName: "Orta Doğu Teknik Üniversitesi",
    },
    {
      type: "ACADEMIC_CALENDAR",
      title: "Akademik takvim",
      url: "https://oidb.metu.edu.tr/tr/akademik-takvim",
      sourceName: "Orta Doğu Teknik Üniversitesi",
    },
    {
      type: "OTHER",
      title: "Yemek ve kampüs hizmetleri",
      url: "https://www.metu.edu.tr/tr/alisveris-yemek-ve-hizmetler",
      sourceName: "Orta Doğu Teknik Üniversitesi",
    },
  ],
  115069: [
    {
      type: "WEBSITE",
      title: "İstanbul Teknik Üniversitesi",
      url: "https://www.itu.edu.tr/",
      sourceName: "İstanbul Teknik Üniversitesi",
    },
    {
      type: "LIBRARY",
      title: "İTÜ Kütüphanesi",
      url: "https://library.itu.edu.tr/",
      sourceName: "İstanbul Teknik Üniversitesi",
    },
    {
      type: "ACADEMIC_CALENDAR",
      title: "Akademik takvim",
      url: "https://www.takvim.sis.itu.edu.tr/AkademikTakvim/TR/akademik-takvim/",
      sourceName: "İstanbul Teknik Üniversitesi",
    },
    {
      type: "OTHER",
      title: "Yeme içme ve kampüs hizmetleri",
      url: "https://global.itu.edu.tr/tr/itu-de-ya%C5%9Fam/yeme-icme-ve-alisveris",
      sourceName: "İstanbul Teknik Üniversitesi",
    },
  ],
};

export function officialLinksForUniversity(externalId: number | null): OfficialUniversityLink[] {
  const catalogLink: OfficialUniversityLink = {
    type: "CATALOG",
    title: "YÖK Atlas üniversite kataloğu",
    url: "https://yokatlas.yok.gov.tr/universite.php",
    sourceName: "Yükseköğretim Kurulu",
  };

  return externalId ? [catalogLink, ...(universitySpecificLinks[externalId] || [])] : [catalogLink];
}
