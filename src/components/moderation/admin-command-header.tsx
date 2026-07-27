import {
  Activity,
  CalendarCheck2,
  CircleAlert,
  Globe2,
  LockKeyhole,
  RadioTower,
  ShieldCheck,
  UsersRound,
  UserRoundX,
} from "lucide-react";

interface AdminCommandHeaderProps {
  role: "MODERATOR" | "ADMIN";
  universityName: string;
  isPlatformWide: boolean;
  openReportCount: number;
  pendingEventCount: number;
  suspendedUserCount: number;
  eventSourceCount: number;
  unhealthySourceCount: number;
  recentActivityCount: number;
  registeredUserCount: number;
}

const stationStyles = {
  blue: "bg-[#315fdb] text-white ring-[#8facff]/30",
  coral: "bg-[#f26b5b] text-white ring-[#ffaaa0]/25",
  saffron: "bg-[#f5b942] text-[#382a06] ring-[#ffd979]/25",
  mint: "bg-[#bfe7d5] text-[#174f39] ring-[#dcf8eb]/25",
} as const;

export function AdminCommandHeader({
  role,
  universityName,
  isPlatformWide,
  openReportCount,
  pendingEventCount,
  suspendedUserCount,
  eventSourceCount,
  unhealthySourceCount,
  recentActivityCount,
  registeredUserCount,
}: AdminCommandHeaderProps) {
  const platformAdmin = role === "ADMIN" && isPlatformWide;
  const stations = [
    {
      href: "#resmi-etkinlikler",
      label: "Etkinlik onayı",
      value: pendingEventCount,
      icon: CalendarCheck2,
      color: "blue" as const,
      detail: pendingEventCount ? "karar bekliyor" : "kuyruk temiz",
    },
    {
      href: "#kullanici-bildirimleri",
      label: "Kullanıcı bildirimi",
      value: openReportCount,
      icon: CircleAlert,
      color: "coral" as const,
      detail: openReportCount ? "inceleme bekliyor" : "açık kayıt yok",
    },
    {
      href: "#kisitli-hesaplar",
      label: "Kısıtlı hesap",
      value: suspendedUserCount,
      icon: UserRoundX,
      color: "saffron" as const,
      detail: suspendedUserCount ? "aktif kısıtlama" : "kısıtlama yok",
    },
    ...(role === "ADMIN"
      ? [
        {
          href: "#kullanicilar",
          label: "Kayıtlı kullanıcı",
          value: registeredUserCount,
          icon: UsersRound,
          color: "mint" as const,
          detail: "hesap dizini",
        },
        {
          href: "#platform-hareketleri",
          label: "Platform hareketi",
          value: recentActivityCount,
          icon: Activity,
          color: "blue" as const,
          detail: "son hareket günlüğü",
        },
        {
          href: "#etkinlik-kaynaklari",
          label: "Resmî kaynak",
          value: eventSourceCount,
          icon: RadioTower,
          color: "mint" as const,
          detail: unhealthySourceCount ? `${unhealthySourceCount} kaynak incelenecek` : "kaynaklar sağlıklı",
        },
      ]
      : []),
  ];
  const attentionCount = openReportCount + pendingEventCount + unhealthySourceCount;

  return (
    <header className="relative mb-8 overflow-hidden rounded-[30px] bg-[#13213c] px-5 py-6 text-white shadow-[0_24px_70px_rgba(19,33,60,.18)] sm:px-7 sm:py-7 lg:px-9">
      <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full border-[42px] border-white/[0.035]" aria-hidden="true" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#8facff]">
              {platformAdmin ? "Platform operasyonları" : "Güven operasyonları"}
            </span>
            <span className="size-1 rounded-full bg-white/30" aria-hidden="true" />
            <span className="truncate text-[11px] font-semibold text-white/55">{universityName}</span>
          </div>
          <h1 className="mt-3 max-w-xl font-heading text-3xl font-bold tracking-[-0.045em] sm:text-4xl">
            {platformAdmin ? "Platform yönetim merkezi" : "Kampüs güvenlik merkezi"}
          </h1>
          <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/62">
            {platformAdmin
              ? "Tüm üniversitelerdeki hareketleri, bildirimleri, kısıtlı hesapları ve resmî etkinlik kaynaklarını tek merkezden yönet."
              : "Bildirimleri kanıta göre sonuçlandır, resmî etkinlikleri doğrula ve kampüs güvenliğini tek akıştan yönet."}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.055] p-4 lg:min-w-[250px]">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[#bfe7d5] text-[#174f39]">
              {platformAdmin ? (
                <Globe2 className="size-4" aria-hidden="true" />
              ) : (
                <LockKeyhole className="size-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-white/45">Erişim düzeyi</p>
              <p className="mt-0.5 text-sm font-bold">
                {role === "ADMIN" ? (platformAdmin ? "Yönetici · tüm platform" : "Yönetici") : "Moderatör"}
              </p>
            </div>
          </div>
          <div className="mt-1 flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] font-semibold text-white/55">
            <ShieldCheck className="size-3.5 text-[#bfe7d5]" aria-hidden="true" />
            Rol ve hesap durumu sunucuda doğrulandı
          </div>
        </div>
      </div>

      <nav className="relative mt-7" aria-label="Yönetim bölümleri">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-white/35">Operasyon hattı</p>
          <p className={`text-[11px] font-bold ${attentionCount ? "text-[#ffd979]" : "text-[#bfe7d5]"}`}>
            {attentionCount ? `${attentionCount} kayıt dikkat bekliyor` : "Tüm kuyruklar temiz"}
          </p>
        </div>
        <div className={`grid gap-2 ${stations.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" : "sm:grid-cols-3"}`}>
          {stations.map((station) => {
            const Icon = station.icon;
            return (
              <a
                key={station.href}
                href={station.href}
                className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/9 bg-white/[0.045] p-3 transition-colors hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8facff]"
              >
                <span className={`grid size-9 shrink-0 place-items-center rounded-xl ring-4 ${stationStyles[station.color]}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-baseline gap-2">
                    <strong className="font-mono text-xl leading-none">{station.value}</strong>
                    <span className="truncate text-[11px] font-bold text-white/75">{station.label}</span>
                  </span>
                  <span className="mt-1 block truncate text-[9px] font-semibold uppercase tracking-[0.1em] text-white/32 group-hover:text-white/50">{station.detail}</span>
                </span>
              </a>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
