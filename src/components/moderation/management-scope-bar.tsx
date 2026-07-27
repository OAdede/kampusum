import Link from "next/link";
import { Building2, Eye, Filter, Globe2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminStudentPreviewPicker } from "@/components/admin-preview/admin-student-preview-picker";
import type { ManagementUniversityOption } from "@/lib/management-scope";

interface ManagementScopeBarProps {
  universities: ManagementUniversityOption[];
  selectedUniversityId: string | null;
  scopeLabel: string;
}

export function ManagementScopeBar({
  universities,
  selectedUniversityId,
  scopeLabel,
}: ManagementScopeBarProps) {
  return (
    <section className="mb-8 overflow-hidden rounded-[24px] border border-[#dbe3ef] bg-white shadow-[0_12px_36px_rgba(38,55,88,.05)]">
      <div className="flex flex-col gap-4 bg-[#13213c] p-4 text-white sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f5b942] text-[#332600]">
            <Eye className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[9px] font-extrabold uppercase tracking-[0.17em] text-[#83a6ff]">
              Öğrenci görünümü
            </p>
            <h2 className="mt-1 font-heading text-lg font-bold">
              Herhangi bir kampüsü öğrenci gözüyle aç
            </h2>
            <p className="mt-1 max-w-2xl text-xs font-medium leading-5 text-white/55">
              227 üniversiteden birini ara; sidebar ve bütün öğrenci sayfaları o kampüse göre açılsın.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] px-3 text-[10px] font-bold text-white/60">
            <LockKeyhole className="size-3.5 text-[#bfe7d5]" aria-hidden="true" />
            Salt okunur · rolün değişmez
          </span>
          <AdminStudentPreviewPicker
            universities={universities}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]">
            {selectedUniversityId ? (
              <Building2 className="size-5" aria-hidden="true" />
            ) : (
              <Globe2 className="size-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.17em] text-[#6f7d94]">
              Yönetim verileri
            </p>
            <h2 className="mt-1 truncate font-heading text-lg font-bold text-[#13213c]">
              {scopeLabel}
            </h2>
            <p className="mt-1 text-xs font-medium leading-5 text-[#75819a]">
              Aşağıdaki kullanıcı, bildirim ve etkinlik kayıtlarını tek kampüse göre filtrele.
            </p>
          </div>
        </div>

        <form
          action="/yonetim/moderasyon"
          method="get"
          className="grid gap-2 sm:grid-cols-[minmax(230px,1fr)_auto] sm:items-center xl:w-[790px]"
        >
          <label className="sr-only" htmlFor="management-university">
            Yönetilecek üniversite
          </label>
          <select
            id="management-university"
            name="universite"
            defaultValue={selectedUniversityId ?? ""}
            className="h-10 min-w-0 rounded-xl border border-[#cfd8e6] bg-[#f8f9fc] px-3 text-sm font-semibold text-[#273550] outline-none transition focus:border-[#2457d6] focus:ring-2 focus:ring-[#2457d6]/20"
          >
            <option value="">Tüm Kampüsler · genel yönetim</option>
            {universities.map((university) => (
              <option key={university.id} value={university.id}>
                {university.name}{university.location ? ` · ${university.location}` : ""}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2 sm:col-span-2 sm:justify-end">
            <Button type="submit" size="sm" className="h-10 rounded-xl font-bold">
              <Filter className="size-4" aria-hidden="true" />
              Filtreyi uygula
            </Button>
            {selectedUniversityId ? (
              <Button
                render={<Link href="/yonetim/moderasyon" />}
                nativeButton={false}
                variant="outline"
                size="sm"
                className="h-10 rounded-xl font-bold"
              >
                Geneli göster
              </Button>
            ) : (
              <span className="flex h-10 items-center rounded-xl bg-[#edf8f3] px-3 text-[11px] font-bold text-[#2d795a]">
                Platform genelini gösteriyor
              </span>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
