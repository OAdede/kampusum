import {
  ArrowUpRight,
  BookOpenText,
  Building2,
  CalendarDays,
  ExternalLink,
  Globe2,
  GraduationCap,
  Library,
  Link2Off,
  MapPinned,
  Megaphone,
  ShieldCheck,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { CampusLinkItem, CampusLinkKind } from "@/lib/campus-links-core";

interface CampusLinksCardProps {
  universityName: string;
  links: CampusLinkItem[];
}

interface LinkVisual {
  label: string;
  icon: LucideIcon;
  iconClassName: string;
}

const linkVisuals: Readonly<Record<CampusLinkKind, LinkVisual>> = {
  OFFICIAL_WEBSITE: {
    label: "Resmî site",
    icon: Globe2,
    iconClassName: "bg-[#e8efff] text-[#2457d6]",
  },
  ACADEMIC_CALENDAR: {
    label: "Akademik takvim",
    icon: CalendarDays,
    iconClassName: "bg-[#fff1c9] text-[#79590b]",
  },
  DINING_HALL: {
    label: "Yemekhane",
    icon: Utensils,
    iconClassName: "bg-[#ffe9e5] text-[#b84b40]",
  },
  STUDENT_AFFAIRS: {
    label: "Öğrenci işleri",
    icon: GraduationCap,
    iconClassName: "bg-[#efecff] text-[#6555c7]",
  },
  LIBRARY: {
    label: "Kütüphane",
    icon: Library,
    iconClassName: "bg-[#e5f6ee] text-[#2d8a62]",
  },
  EVENTS: {
    label: "Duyuru ve etkinlik",
    icon: Megaphone,
    iconClassName: "bg-[#e9f5ff] text-[#2875a9]",
  },
  CAMPUS_MAP: {
    label: "Kampüs haritası",
    icon: MapPinned,
    iconClassName: "bg-[#fff0e5] text-[#b86028]",
  },
  UNIVERSITY_CATALOG: {
    label: "Üniversite kataloğu",
    icon: BookOpenText,
    iconClassName: "bg-[#edf1f7] text-[#59677f]",
  },
  OTHER: {
    label: "Kampüs hizmeti",
    icon: Building2,
    iconClassName: "bg-[#edf1f7] text-[#59677f]",
  },
};

export function CampusLinksCard({ universityName, links }: CampusLinksCardProps) {
  return (
    <section
      aria-labelledby="campus-links-heading"
      className="overflow-hidden rounded-[24px] border border-[#dfe5ef] bg-white shadow-[0_12px_38px_rgba(38,55,88,.05)]"
    >
      <div className="relative overflow-hidden bg-[#13213c] px-5 py-5 text-white">
        <Globe2
          aria-hidden="true"
          className="absolute -bottom-8 -right-5 size-28 text-white/[0.045]"
          strokeWidth={1.25}
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#9db5f7]">
              <span className="size-1.5 rounded-full bg-[#f5b942]" />
              Resmî kampüs kaynakları
            </p>
            <h2
              id="campus-links-heading"
              className="mt-2 font-heading text-lg font-bold tracking-[-0.035em]"
            >
              Kampüs bağlantıları
            </h2>
            <p className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-5 text-white/55" title={universityName}>
              {universityName}
            </p>
          </div>
          {links.length > 0 && (
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.07] font-mono text-[11px] font-bold text-white/80">
              {links.length}
            </span>
          )}
        </div>
      </div>

      {links.length > 0 ? (
        <ul className="divide-y divide-[#e8ecf3]" aria-label="Resmî kampüs bağlantıları">
          {links.map((link) => {
            const visual = linkVisuals[link.kind];
            const Icon = visual.icon;

            return (
              <li key={link.id}>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${link.title} bağlantısını yeni sekmede aç`}
                  className="group flex min-h-[76px] items-center gap-3 px-4 py-3.5 outline-none transition-colors hover:bg-[#f8faff] focus-visible:bg-[#f8faff] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2457d6] motion-reduce:transition-none"
                >
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${visual.iconClassName}`}>
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#8995aa]">
                      {visual.label}
                      {link.verified && (
                        <ShieldCheck className="size-3 text-[#2d8a62]" aria-label="Kaynak doğrulandı" />
                      )}
                    </span>
                    <span className="mt-1 block text-[12px] font-extrabold leading-5 text-[#26334d]">
                      {link.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[9px] font-semibold text-[#97a1b3]">
                      {link.sourceName}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-[#9aa5b7] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-focus-visible:-translate-y-0.5 group-focus-visible:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-5 py-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#edf1f7] text-[#7b879c]">
            <Link2Off className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-sm font-extrabold text-[#26334d]">Henüz resmî bağlantı yok</h3>
          <p className="mx-auto mt-2 max-w-[240px] text-[11px] font-medium leading-5 text-[#778399]">
            Resmî site, akademik takvim ve öğrenci hizmetleri doğrulandığında burada görünür.
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-[#e8ecf3] bg-[#f8faff] px-4 py-3 text-[9px] font-semibold text-[#7b879c]">
        <ExternalLink className="size-3.5 text-[#2457d6]" aria-hidden="true" />
        Bağlantılar güvenli biçimde yeni sekmede açılır.
      </div>
    </section>
  );
}
