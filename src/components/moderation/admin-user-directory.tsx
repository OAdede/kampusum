import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleUserRound,
  Filter,
  GraduationCap,
  Search,
  ShieldCheck,
  UserRoundSearch,
} from "lucide-react";
import type { AdminUserDirectoryFilters } from "@/lib/admin-user-filters";
import { adminUserDirectoryHref } from "@/lib/admin-user-filters";
import type {
  AdminUserDirectoryItem,
  AdminUserDirectorySnapshot,
} from "@/lib/admin-users";

interface AdminUserDirectoryProps {
  snapshot: AdminUserDirectorySnapshot;
  filters: AdminUserDirectoryFilters;
  universityId: string | null;
  scopeLabel: string;
}

const statusMeta: Record<
  AdminUserDirectoryItem["accountStatus"],
  { label: string; className: string }
> = {
  ACTIVE: { label: "Aktif", className: "bg-[#e5f6ee] text-[#246d50]" },
  SUSPENDED: { label: "Kısıtlı", className: "bg-[#fff0ed] text-[#a23e32]" },
  DELETION_PENDING: { label: "Silme sırasında", className: "bg-[#fff4d8] text-[#7a5911]" },
  DELETED: { label: "Ayrıldı", className: "bg-[#edf0f5] text-[#68758b]" },
};

const roleLabels: Record<AdminUserDirectoryItem["role"], string> = {
  STUDENT: "Öğrenci",
  MODERATOR: "Moderatör",
  ADMIN: "Yönetici",
};

const campusRoleLabels: Record<AdminUserDirectoryItem["campusRole"], string> = {
  STUDENT: "Öğrenci",
  GRADUATE: "Mezun",
  STAFF: "Personel",
};

const deletionStateLabels: Record<
  NonNullable<AdminUserDirectoryItem["deletionState"]>,
  string
> = {
  DELETION_PENDING: "Silme bekliyor",
  PROCESSING: "Siliniyor",
  FAILED_RETRYABLE: "Silme yeniden denenecek",
  COMPLETED: "Silme tamamlandı",
  CANCELLED: "Silme iptal edildi",
};

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeZone: "Europe/Istanbul",
});

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("tr-TR"))
    .join("") || "K";
}

export function AdminUserDirectory({
  snapshot,
  filters,
  universityId,
  scopeLabel,
}: AdminUserDirectoryProps) {
  const hasFilters =
    Boolean(filters.query) ||
    filters.status !== "ALL" ||
    filters.role !== "ALL";
  const resetHref = adminUserDirectoryHref({
    query: "",
    status: "ALL",
    role: "ALL",
    page: 1,
  }, universityId, 1);

  return (
    <section className="mb-8 overflow-hidden rounded-[28px] border border-[#dfe5ef] bg-white shadow-[0_18px_60px_rgba(38,55,88,.07)]">
      <header className="border-b border-[#e5eaf2] bg-[linear-gradient(120deg,#fff_0%,#f7f9fd_72%,#edf3ff_100%)] px-5 py-6 sm:px-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#e8efff] text-[#2457d6]">
              <UserRoundSearch className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#315fdb]">
                Yalnızca yönetici
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold tracking-[-0.035em] text-[#13213c]">
                Kayıtlı kullanıcılar
              </h2>
              <p className="mt-1 text-xs font-medium leading-5 text-[#75819a]">
                {scopeLabel} kapsamında {snapshot.total.toLocaleString("tr-TR")} hesap bulunuyor.
              </p>
            </div>
          </div>

          <p className="rounded-full bg-[#13213c] px-3 py-1.5 font-mono text-[10px] font-bold text-white">
            Sayfa {snapshot.page} / {snapshot.totalPages}
          </p>
        </div>

        <form
          action="/yonetim/moderasyon"
          method="get"
          className="mt-5 grid gap-2 md:grid-cols-[minmax(220px,1fr)_180px_160px_auto]"
        >
          {universityId && <input type="hidden" name="universite" value={universityId} />}
          <label className="relative min-w-0">
            <span className="sr-only">Kullanıcı ara</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8792a6]" aria-hidden="true" />
            <input
              name="q"
              defaultValue={filters.query}
              maxLength={80}
              placeholder="İsim, e-posta veya bölüm ara"
              className="h-11 w-full rounded-xl border border-[#cfd8e6] bg-white pl-10 pr-3 text-sm font-semibold text-[#273550] outline-none transition placeholder:font-medium placeholder:text-[#929daf] focus:border-[#2457d6] focus:ring-2 focus:ring-[#2457d6]/20"
            />
          </label>
          <label>
            <span className="sr-only">Hesap durumu</span>
            <select
              name="hesap"
              defaultValue={filters.status}
              className="h-11 w-full rounded-xl border border-[#cfd8e6] bg-white px-3 text-sm font-semibold text-[#273550] outline-none focus:border-[#2457d6] focus:ring-2 focus:ring-[#2457d6]/20"
            >
              <option value="ALL">Tüm hesap durumları</option>
              <option value="ACTIVE">Aktif</option>
              <option value="SUSPENDED">Kısıtlı</option>
              <option value="DELETION_PENDING">Silme sırasında</option>
              <option value="DELETED">Ayrılan</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Sistem rolü</span>
            <select
              name="rol"
              defaultValue={filters.role}
              className="h-11 w-full rounded-xl border border-[#cfd8e6] bg-white px-3 text-sm font-semibold text-[#273550] outline-none focus:border-[#2457d6] focus:ring-2 focus:ring-[#2457d6]/20"
            >
              <option value="ALL">Tüm roller</option>
              <option value="STUDENT">Öğrenci</option>
              <option value="MODERATOR">Moderatör</option>
              <option value="ADMIN">Yönetici</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2457d6] px-4 text-sm font-bold text-white transition hover:bg-[#1e4fc7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6] md:flex-none"
            >
              <Filter className="size-4" aria-hidden="true" />
              Filtrele
            </button>
            {hasFilters && (
              <Link
                href={resetHref}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#cfd8e6] px-3 text-xs font-bold text-[#63708a] hover:bg-[#f5f7fb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"
              >
                Temizle
              </Link>
            )}
          </div>
        </form>
      </header>

      {snapshot.users.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <CircleUserRound className="mx-auto size-10 text-[#8792a6]" aria-hidden="true" />
          <h3 className="mt-3 font-heading text-lg font-bold text-[#33405a]">
            Bu filtrelerle kullanıcı bulunamadı
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs font-medium leading-5 text-[#7b879c]">
            Arama metnini veya hesap filtrelerini değiştirerek yeniden dene.
          </p>
          {hasFilters && (
            <Link
              href={resetHref}
              className="mt-4 inline-flex rounded-xl bg-[#edf3ff] px-4 py-2 text-xs font-bold text-[#2457d6]"
            >
              Tüm kullanıcıları göster
            </Link>
          )}
        </div>
      ) : (
        <ol className="divide-y divide-[#edf0f5] px-4 sm:px-7">
          {snapshot.users.map((user) => {
            const status = statusMeta[user.accountStatus];
            return (
              <li
                key={user.id}
                className="grid gap-4 py-5 lg:grid-cols-[minmax(250px,1.35fr)_minmax(180px,1fr)_150px_150px] lg:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#13213c] font-mono text-xs font-bold text-white">
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-[#13213c]">{user.name}</p>
                      <span className={`rounded-full px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.08em] ${status.className}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-[#6f7b91]">
                      {user.email || "E-posta bilgisi bulunmuyor"}
                    </p>
                    <p className="mt-1 truncate text-[11px] font-semibold text-[#929daf]">
                      {user.universityName}{user.department ? ` · ${user.department}` : ""}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 lg:block">
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#929daf]">Rol</p>
                    <p className="mt-1 text-xs font-bold text-[#33405a]">
                      {user.role === "STUDENT"
                        ? campusRoleLabels[user.campusRole]
                        : `${roleLabels[user.role]} · ${campusRoleLabels[user.campusRole]}`}
                    </p>
                  </div>
                  <div className="lg:mt-3">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#929daf]">Güven</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[#33405a]">
                      {user.academicEmailVerified ? (
                        <GraduationCap className="size-3.5 text-[#2d8a62]" aria-hidden="true" />
                      ) : user.linkedInConnected ? (
                        <ShieldCheck className="size-3.5 text-[#2457d6]" aria-hidden="true" />
                      ) : (
                        <CircleUserRound className="size-3.5 text-[#8792a6]" aria-hidden="true" />
                      )}
                      {user.academicEmailVerified
                        ? "Akademik e-posta"
                        : user.linkedInConnected
                          ? "LinkedIn bağlı"
                          : "Beyan edilmiş"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#929daf]">Kayıt tarihi</p>
                  <time className="mt-1 block text-xs font-bold text-[#33405a]" dateTime={user.createdAt}>
                    {dateFormatter.format(new Date(user.createdAt))}
                  </time>
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-[#8792a6]">
                    {user.onboardingCompleted && <CheckCircle2 className="size-3 text-[#2d8a62]" aria-hidden="true" />}
                    {user.onboardingCompleted ? "Profil tamamlandı" : "Profil bekleniyor"}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f9fc] px-3 py-2.5 lg:block">
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#929daf]">Üretim</p>
                    <p className="mt-1 text-xs font-bold text-[#33405a]">
                      {user.contentCount.toLocaleString("tr-TR")} içerik
                    </p>
                  </div>
                  {user.deletionState && (
                    <span className="text-right text-[9px] font-bold uppercase tracking-[0.08em] text-[#a23e32] lg:mt-2 lg:block lg:text-left">
                      {deletionStateLabels[user.deletionState]}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <footer className="flex flex-col gap-3 border-t border-[#e5eaf2] bg-[#f8f9fc] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p className="text-[11px] font-semibold text-[#6f7b91]">
          {snapshot.total
            ? `${((snapshot.page - 1) * snapshot.pageSize + 1).toLocaleString("tr-TR")}–${Math.min(snapshot.page * snapshot.pageSize, snapshot.total).toLocaleString("tr-TR")} / ${snapshot.total.toLocaleString("tr-TR")} kullanıcı`
            : "Gösterilecek kullanıcı yok"}
        </p>
        <nav className="flex items-center gap-2" aria-label="Kullanıcı sayfaları">
          {snapshot.page > 1 ? (
            <Link
              href={adminUserDirectoryHref(filters, universityId, snapshot.page - 1)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#cfd8e6] bg-white px-3 text-xs font-bold text-[#33405a] hover:bg-[#edf3ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Önceki
            </Link>
          ) : (
            <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#e3e7ee] px-3 text-xs font-bold text-[#a5adbb]">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Önceki
            </span>
          )}
          {snapshot.page < snapshot.totalPages ? (
            <Link
              href={adminUserDirectoryHref(filters, universityId, snapshot.page + 1)}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#13213c] px-3 text-xs font-bold text-white hover:bg-[#243553] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"
            >
              Sonraki
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#e3e7ee] px-3 text-xs font-bold text-[#a5adbb]">
              Sonraki
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </span>
          )}
        </nav>
      </footer>
    </section>
  );
}
