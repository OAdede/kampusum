export type OfficialUniversityLink = {
  type: "CATALOG" | "WEBSITE" | "STUDENT_AFFAIRS" | "ACADEMIC_CALENDAR" | "LIBRARY" | "EVENTS" | "MAP" | "OTHER";
  title: string;
  url: string;
  sourceName: string;
};

const universitySpecificLinks: Readonly<Record<number, readonly OfficialUniversityLink[]>> = {
  101458: [
    { type: "WEBSITE", title: "Akdeniz Üniversitesi", url: "https://www.akdeniz.edu.tr/", sourceName: "Akdeniz Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Öğrenci İşleri Daire Başkanlığı", url: "https://oidb.akdeniz.edu.tr/", sourceName: "Akdeniz Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://oidb.akdeniz.edu.tr/tr/akademik-takvim", sourceName: "Akdeniz Üniversitesi" },
    { type: "LIBRARY", title: "Merkez Kütüphane", url: "https://kutuphane.akdeniz.edu.tr/", sourceName: "Akdeniz Üniversitesi" },
  ],
  102261: [
    { type: "WEBSITE", title: "Anadolu Üniversitesi", url: "https://www.anadolu.edu.tr/", sourceName: "Anadolu Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Öğrenci işlemleri", url: "https://www.anadolu.edu.tr/ogrenci-isleri", sourceName: "Anadolu Üniversitesi" },
    { type: "EVENTS", title: "Etkinlikler", url: "https://www.anadolu.edu.tr/etkinlikler", sourceName: "Anadolu Üniversitesi" },
  ],
  105118: [
    { type: "WEBSITE", title: "İhsan Doğramacı Bilkent Üniversitesi", url: "https://w3.bilkent.edu.tr/", sourceName: "İhsan Doğramacı Bilkent Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Bilkent öğrencileri", url: "https://w3.bilkent.edu.tr/www/bilkent-ogrencileri/", sourceName: "İhsan Doğramacı Bilkent Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://w3.bilkent.edu.tr/www/akademik-takvim-2026-2027/", sourceName: "İhsan Doğramacı Bilkent Üniversitesi" },
    { type: "LIBRARY", title: "Bilkent Üniversitesi Kütüphanesi", url: "https://library.bilkent.edu.tr/", sourceName: "İhsan Doğramacı Bilkent Üniversitesi" },
  ],
  107211: [
    { type: "WEBSITE", title: "Çukurova Üniversitesi", url: "https://www.cu.edu.tr/", sourceName: "Çukurova Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://cu.edu.tr/tr/students/academic-calendar/", sourceName: "Çukurova Üniversitesi" },
    { type: "LIBRARY", title: "Merkez Kütüphane", url: "https://library.cu.edu.tr/", sourceName: "Çukurova Üniversitesi" },
  ],
  109868: [
    { type: "WEBSITE", title: "Erciyes Üniversitesi", url: "https://www.erciyes.edu.tr/", sourceName: "Erciyes Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Öğrenci İşleri Daire Başkanlığı", url: "https://ogrisl.erciyes.edu.tr/", sourceName: "Erciyes Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://ogrisl.erciyes.edu.tr/tr/a-t/akademik-takvim", sourceName: "Erciyes Üniversitesi" },
    { type: "LIBRARY", title: "Merkez Kütüphane", url: "https://kutuphane.erciyes.edu.tr/", sourceName: "Erciyes Üniversitesi" },
  ],
  117127: [
    { type: "WEBSITE", title: "Karadeniz Teknik Üniversitesi", url: "https://www.ktu.edu.tr/", sourceName: "Karadeniz Teknik Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Öğrenci İşleri Daire Başkanlığı", url: "https://www.ktu.edu.tr/oidb", sourceName: "Karadeniz Teknik Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://www.ktu.edu.tr/tr/akademik-takvim", sourceName: "Karadeniz Teknik Üniversitesi" },
    { type: "LIBRARY", title: "Kütüphane ve Dokümantasyon", url: "https://www.ktu.edu.tr/kutuphane", sourceName: "Karadeniz Teknik Üniversitesi" },
  ],
  118853: [
    { type: "WEBSITE", title: "Koç Üniversitesi", url: "https://www.ku.edu.tr/", sourceName: "Koç Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Kayıt ve Öğrenci İşleri", url: "https://registrar.ku.edu.tr/", sourceName: "Koç Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://registrar.ku.edu.tr/tr/academic-calendar/", sourceName: "Koç Üniversitesi" },
    { type: "LIBRARY", title: "Suna Kıraç Kütüphanesi", url: "https://library.ku.edu.tr/", sourceName: "Koç Üniversitesi" },
  ],
  123400: [
    { type: "WEBSITE", title: "Sabancı Üniversitesi", url: "https://www.sabanciuniv.edu/tr", sourceName: "Sabancı Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Öğrenci kaynakları", url: "https://www.sabanciuniv.edu/tr/akademik/kayit-ve-basvuru/ogrenci-kaynaklari", sourceName: "Sabancı Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://www.sabanciuniv.edu/tr/akademik-takvim", sourceName: "Sabancı Üniversitesi" },
    { type: "LIBRARY", title: "Bilgi Merkezi", url: "https://library.sabanciuniv.edu/", sourceName: "Sabancı Üniversitesi" },
  ],
  362386: [
    { type: "WEBSITE", title: "Bursa Uludağ Üniversitesi", url: "https://www.uludag.edu.tr/", sourceName: "Bursa Uludağ Üniversitesi" },
    { type: "STUDENT_AFFAIRS", title: "Öğrenci İşleri Daire Başkanlığı", url: "https://www.uludag.edu.tr/oidb", sourceName: "Bursa Uludağ Üniversitesi" },
    { type: "ACADEMIC_CALENDAR", title: "Akademik takvim", url: "https://www.uludag.edu.tr/oidb/akademik-takvim-69873", sourceName: "Bursa Uludağ Üniversitesi" },
    { type: "LIBRARY", title: "Kütüphane ve Dokümantasyon", url: "https://www.uludag.edu.tr/kutuphane", sourceName: "Bursa Uludağ Üniversitesi" },
  ],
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

export const featuredUniversityExternalIds = Object.freeze(
  Object.keys(universitySpecificLinks)
    .map(Number)
    .sort((left, right) => left - right),
);

export function officialLinksForUniversity(externalId: number | null): OfficialUniversityLink[] {
  const catalogLink: OfficialUniversityLink = {
    type: "CATALOG",
    title: "YÖK Atlas üniversite kataloğu",
    url: "https://yokatlas.yok.gov.tr/universite.php",
    sourceName: "Yükseköğretim Kurulu",
  };

  return externalId ? [catalogLink, ...(universitySpecificLinks[externalId] || [])] : [catalogLink];
}
