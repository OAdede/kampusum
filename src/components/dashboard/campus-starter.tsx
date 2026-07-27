import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenText,
  CalendarPlus,
  Clock3,
  MessageCircle,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

interface CampusStarterProps {
  feedEmpty: boolean;
  eventsEmpty: boolean;
  communitiesEmpty: boolean;
  resourcesEmpty: boolean;
  scheduleEmpty: boolean;
  readOnly?: boolean;
}

interface StarterAction {
  key: string;
  title: string;
  description: string;
  // Shown instead of `description` in admin student preview, where the card is a
  // read-only status tile rather than a call to action.
  readOnlyTitle: string;
  readOnlyDescription: string;
  href: string;
  icon: LucideIcon;
  iconClassName: string;
  isEmpty: boolean;
}

export function CampusStarter({
  feedEmpty,
  eventsEmpty,
  communitiesEmpty,
  resourcesEmpty,
  scheduleEmpty,
  readOnly = false,
}: CampusStarterProps) {
  const actions: StarterAction[] = [
    {
      key: "feed",
      title: "Konuşmayı başlat",
      description: "Bir duyuru paylaş veya kampüse soru sor.",
      readOnlyTitle: "Kampüs akışı",
      readOnlyDescription: "Bu kampüste henüz paylaşım yok.",
      href: "/akis?yeni=1",
      icon: MessageCircle,
      iconClassName: "bg-[#e8efff] text-[#2457d6]",
      isEmpty: feedEmpty,
    },
    {
      key: "event",
      title: "Etkinlik ekle",
      description: "Bir atölyeyi, buluşmayı veya etkinliği duyur.",
      readOnlyTitle: "Etkinlik alanı",
      readOnlyDescription: "Bu kampüste yaklaşan etkinlik yok.",
      href: "/etkinlikler?yeni=1",
      icon: CalendarPlus,
      iconClassName: "bg-[#fff1c9] text-[#79590b]",
      isEmpty: eventsEmpty,
    },
    {
      key: "community",
      title: "Topluluk kur",
      description: "Aynı ilgi alanındaki öğrencileri bir araya getir.",
      readOnlyTitle: "Topluluk alanı",
      readOnlyDescription: "Bu kampüste kayıtlı topluluk yok.",
      href: "/topluluklar?yeni=1",
      icon: UsersRound,
      iconClassName: "bg-[#e5f6ee] text-[#2d8a62]",
      isEmpty: communitiesEmpty,
    },
    {
      key: "resource",
      title: "Kaynak paylaş",
      description: "Not, sunum veya yararlı bir bağlantı bırak.",
      readOnlyTitle: "Kaynak alanı",
      readOnlyDescription: "Bu kampüste paylaşılan kaynak yok.",
      href: "/kaynaklar?yeni=1",
      icon: BookOpenText,
      iconClassName: "bg-[#ffe9e5] text-[#c34c40]",
      isEmpty: resourcesEmpty,
    },
    {
      key: "schedule",
      title: "Programını ekle",
      description: "Bugünün dersini, teslimini veya durağını kaydet.",
      readOnlyTitle: "Kişisel program",
      readOnlyDescription: "Önizleme hesabının kayıtlı programı yok.",
      href: "/dashboard?yeni=program",
      icon: Clock3,
      iconClassName: "bg-[#efecff] text-[#6555c7]",
      isEmpty: scheduleEmpty,
    },
  ];
  const missingActions = actions.filter((action) => action.isEmpty);

  if (missingActions.length < 2) return null;

  const isFreshCampus = missingActions.length === actions.length;

  return (
    <section className="overflow-hidden rounded-[24px] border border-[#dce3ef] bg-white shadow-[0_14px_42px_rgba(38,55,88,.055)]">
      <div className="border-b border-[#e8ecf3] px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">
              Kampüs başlangıç haritası
            </p>
            <h2 className="mt-2 text-balance font-heading text-xl font-bold tracking-[-0.035em] text-[#13213c]">
              {readOnly
                ? isFreshCampus ? "Bu kampüs henüz hiç kullanılmamış" : "Bu kampüste boş alanlar var"
                : isFreshCampus ? "Bu kampüs bugün seninle açılıyor" : "Kampüste katkı bekleyen alanlar var"}
            </h2>
            <p className="mt-2 max-w-xl text-xs font-medium leading-5 text-[#6c7890]">
              {readOnly
                ? "Öğrenci önizlemesi salt okunurdur; aşağıdaki alanlar bu kampüste henüz içerik olmadığını gösterir."
                : "Sana en yakın adımı seç. Her katkı yalnızca kendi üniversitendeki öğrencilerle buluşur."}
            </p>
          </div>
          <span className="w-fit rounded-full bg-[#edf3ff] px-3 py-1.5 font-mono text-[9px] font-bold text-[#2457d6]">
            {readOnly
              ? `${missingActions.length} alan boş`
              : `${missingActions.length} alan katkı bekliyor`}
          </span>
        </div>
      </div>

      <div className="grid gap-px bg-[#e8ecf3] sm:grid-cols-2">
        {missingActions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.key}
              href={readOnly ? action.href.split("?")[0] : action.href}
              aria-label={readOnly ? `${action.title}: öğrenci önizlemesinde salt okunur` : undefined}
              className={`group flex min-h-28 items-start gap-3 bg-white p-5 outline-none transition-colors hover:bg-[#f8faff] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2457d6] motion-reduce:transition-none ${missingActions.length % 2 === 1 && index === missingActions.length - 1 ? "sm:col-span-2" : ""}`}
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${action.iconClassName}`}>
                <Icon className="size-4.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-3 text-sm font-extrabold text-[#26334d]">
                  {readOnly ? action.readOnlyTitle : action.title}
                  <ArrowUpRight className="size-4 shrink-0 text-[#9aa5b7] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
                <span className="mt-1.5 block text-[11px] font-medium leading-5 text-[#778399]">
                  {readOnly ? action.readOnlyDescription : action.description}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
