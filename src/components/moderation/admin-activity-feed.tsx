import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  BookOpenCheck,
  CalendarPlus,
  CalendarX,
  FileText,
  FilePenLine,
  ShieldAlert,
  UserPlus,
  UserRoundMinus,
  UsersRound,
  Eye,
  Trash2,
} from "lucide-react";
import type {
  AdminActivityKind,
  AdminActivitySnapshot,
} from "@/lib/admin-activity-types";

interface AdminActivityFeedProps {
  activity: AdminActivitySnapshot;
  scopeLabel: string;
}

const kindConfig: Record<
  AdminActivityKind,
  {
    label: string;
    icon: LucideIcon;
    markerClassName: string;
  }
> = {
  USER_REGISTERED: {
    label: "Yeni kayıt",
    icon: UserPlus,
    markerClassName: "bg-[#315fdb] text-white",
  },
  ACCOUNT_DELETION_REQUESTED: {
    label: "Silme talebi",
    icon: UserRoundMinus,
    markerClassName: "bg-[#f5b942] text-[#382a06]",
  },
  ACCOUNT_DELETED: {
    label: "Hesap kapandı",
    icon: UserRoundMinus,
    markerClassName: "bg-[#f26b5b] text-white",
  },
  POST_CREATED: {
    label: "Paylaşım",
    icon: FileText,
    markerClassName: "bg-[#765ad6] text-white",
  },
  POST_UPDATED: {
    label: "Paylaşım düzenlendi",
    icon: FilePenLine,
    markerClassName: "bg-[#765ad6] text-white",
  },
  POST_REMOVED: {
    label: "Paylaşım kaldırıldı",
    icon: Trash2,
    markerClassName: "bg-[#f26b5b] text-white",
  },
  RESOURCE_CREATED: {
    label: "Kaynak",
    icon: BookOpenCheck,
    markerClassName: "bg-[#bfe7d5] text-[#174f39]",
  },
  RESOURCE_UPDATED: {
    label: "Kaynak düzenlendi",
    icon: FilePenLine,
    markerClassName: "bg-[#bfe7d5] text-[#174f39]",
  },
  RESOURCE_REMOVED: {
    label: "Kaynak kaldırıldı",
    icon: Trash2,
    markerClassName: "bg-[#f26b5b] text-white",
  },
  EVENT_CREATED: {
    label: "Etkinlik",
    icon: CalendarPlus,
    markerClassName: "bg-[#315fdb] text-white",
  },
  EVENT_UPDATED: {
    label: "Etkinlik güncellendi",
    icon: FilePenLine,
    markerClassName: "bg-[#315fdb] text-white",
  },
  EVENT_CANCELLED: {
    label: "İptal",
    icon: CalendarX,
    markerClassName: "bg-[#f26b5b] text-white",
  },
  COMMUNITY_CREATED: {
    label: "Topluluk",
    icon: UsersRound,
    markerClassName: "bg-[#bfe7d5] text-[#174f39]",
  },
  COMMUNITY_UPDATED: {
    label: "Topluluk güncellendi",
    icon: FilePenLine,
    markerClassName: "bg-[#bfe7d5] text-[#174f39]",
  },
  COMMUNITY_REMOVED: {
    label: "Topluluk kaldırıldı",
    icon: Trash2,
    markerClassName: "bg-[#f26b5b] text-white",
  },
  MODERATION_ACTION: {
    label: "Moderasyon",
    icon: ShieldAlert,
    markerClassName: "bg-[#13213c] text-white",
  },
  ADMIN_STUDENT_PREVIEW: {
    label: "Öğrenci önizlemesi",
    icon: Eye,
    markerClassName: "bg-[#f5b942] text-[#382a06]",
  },
};

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export function AdminActivityFeed({ activity, scopeLabel }: AdminActivityFeedProps) {
  const summaryItems = [
    {
      label: "Aktif kampüs",
      value: activity.summary.activeUniversityCount,
      detail: scopeLabel === "Tüm Kampüsler" ? "platform kataloğunda" : "seçili kapsam",
    },
    {
      label: "Toplam kullanıcı",
      value: activity.summary.totalUserCount,
      detail: "sistem hesabı hariç",
    },
    {
      label: "Aktif hesap",
      value: activity.summary.activeUserCount,
      detail: "şu an erişebilir",
    },
    {
      label: "Silme sırasında",
      value: activity.summary.pendingDeletionCount,
      detail: "bekleyen / işlenen",
    },
    {
      label: "Ayrılan kullanıcı",
      value: activity.summary.completedDeletionCount,
      detail: "silme tamamlandı",
    },
  ];

  return (
    <section className="mb-8 overflow-hidden rounded-[28px] border border-[#dfe5ef] bg-white shadow-[0_18px_60px_rgba(38,55,88,.07)]">
      <header className="border-b border-[#e5eaf2] bg-[linear-gradient(120deg,#fff_0%,#f7f9fd_68%,#edf3ff_100%)] px-5 py-6 sm:px-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#315fdb]">
              Yalnızca yönetici
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold tracking-[-0.035em] text-[#13213c] sm:text-3xl">
              Platform hareketleri
            </h2>
            <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-[#63708a]">
              {scopeLabel === "Tüm Kampüsler"
                ? "Kimin kayıt olduğunu, ayrılma taleplerini ve kullanıcıların oluşturduğu içerikleri tüm kampüslerde kronolojik olarak izle."
                : `${scopeLabel} kapsamındaki kayıt, ayrılma ve içerik hareketlerini kronolojik olarak izle.`}
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-[#dce4f0] bg-white/80 px-3 py-2 text-right">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-[#8792a6]">
              Son güncelleme
            </p>
            <time
              className="mt-1 block text-xs font-bold text-[#33405a]"
              dateTime={activity.generatedAt}
            >
              {dateFormatter.format(new Date(activity.generatedAt))}
            </time>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-2 lg:grid-cols-5">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#e2e7ef] bg-white/85 px-4 py-3"
            >
              <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#7b879c]">
                {item.label}
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold text-[#13213c]">
                {item.value}
              </dd>
              <p className="mt-0.5 text-[10px] font-semibold text-[#9aa4b5]">
                {item.detail}
              </p>
            </div>
          ))}
        </dl>
      </header>

      {activity.items.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <ShieldAlert className="mx-auto size-9 text-[#8792a6]" aria-hidden="true" />
          <h3 className="mt-3 font-heading text-lg font-bold text-[#33405a]">
            Henüz hareket kaydı yok
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs font-medium leading-5 text-[#7b879c]">
            Gerçek kullanıcı ve içerik hareketleri oluştuğunda burada görünecek.
          </p>
        </div>
      ) : (
        <ol className="max-h-[760px] overflow-y-auto overscroll-contain px-4 sm:px-7">
          {activity.items.map((item) => {
            const config = kindConfig[item.kind];
            const Icon = config.icon;
            return (
              <li
                key={item.id}
                className="grid grid-cols-[42px_minmax(0,1fr)] gap-3 border-b border-[#edf0f5] py-4 last:border-b-0 sm:grid-cols-[46px_minmax(0,1fr)_170px] sm:gap-4"
              >
                <span
                  className={`grid size-10 place-items-center rounded-2xl shadow-sm ${config.markerClassName}`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="rounded-full bg-[#f0f3f8] px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#63708a]">
                      {config.label}
                    </span>
                    <span className="truncate text-[11px] font-semibold text-[#8a95a8]">
                      {item.universityName}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[#33405a]">
                    <strong className="font-bold text-[#13213c]">{item.actorName}</strong>{" "}
                    {item.title.toLocaleLowerCase("tr-TR")}.
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs font-medium leading-5 text-[#7b879c]">
                    {item.detail}
                  </p>
                  <time
                    className="mt-2 block font-mono text-[10px] font-semibold text-[#9aa4b5] sm:hidden"
                    dateTime={item.occurredAt}
                  >
                    {dateFormatter.format(new Date(item.occurredAt))}
                  </time>
                </div>

                <div className="hidden items-end justify-between gap-2 sm:flex sm:flex-col">
                  <time
                    className="font-mono text-[10px] font-semibold text-[#8792a6]"
                    dateTime={item.occurredAt}
                  >
                    {dateFormatter.format(new Date(item.occurredAt))}
                  </time>
                  {item.href && (
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#315fdb] hover:text-[#244ebd] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315fdb]"
                    >
                      Kampüsü incele
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <footer className="flex items-start gap-2 border-t border-[#e5eaf2] bg-[#f8f9fc] px-5 py-4 text-[11px] font-medium leading-5 text-[#6f7b91] sm:px-7">
        <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-[#315fdb]" aria-hidden="true" />
        Gizlilik gereği özel mesaj içerikleri bu ekrana alınmaz. Yalnızca platform işlemleri ve moderasyon kayıtları gösterilir.
      </footer>
    </section>
  );
}
