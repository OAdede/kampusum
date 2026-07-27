import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  Globe2,
  Heart,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminCampusFeedPreview } from "@/lib/admin-campus-feed";
import type { ManagementUniversityOption } from "@/lib/management-scope";

const toneClasses = {
  blue: "bg-[#e8efff] text-[#2457d6]",
  mint: "bg-[#e5f6ee] text-[#2d8a62]",
  saffron: "bg-[#fff1c9] text-[#79590b]",
  coral: "bg-[#ffe9e5] text-[#c34c40]",
  violet: "bg-[#efecff] text-[#6555c7]",
};

interface AdminCampusFeedSelectorProps {
  universities: ManagementUniversityOption[];
  selectedUniversityId: string | null;
  actionPath?: "/akis" | "/yonetim/akis";
}

export function AdminCampusFeedSelector({
  universities,
  selectedUniversityId,
  actionPath = "/yonetim/akis",
}: AdminCampusFeedSelectorProps) {
  const managementHref = selectedUniversityId
    ? `/yonetim/moderasyon?universite=${encodeURIComponent(selectedUniversityId)}`
    : "/yonetim/moderasyon";

  return (
    <section className="mb-6 rounded-[24px] border border-[#dbe3ef] bg-white p-4 shadow-[0_12px_36px_rgba(38,55,88,.05)] sm:p-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]">
            <Eye className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.17em] text-[#6f7d94]">
              Salt okunur yönetici görünümü
            </p>
            <h2 className="mt-1 font-heading text-lg font-bold text-[#13213c]">
              İncelenecek kampüsü seç
            </h2>
            <p className="mt-1 max-w-xl text-xs font-medium leading-5 text-[#75819a]">
              Öğrencilerin gördüğü yerel ve global akışı görüntüle. Bu ekranda beğeni, yanıt ve paylaşım işlemleri kapalıdır.
            </p>
          </div>
        </div>

        <form
          action={actionPath}
          method="get"
          className="grid gap-2 sm:grid-cols-[minmax(250px,1fr)_auto_auto] sm:items-center xl:w-[650px]"
        >
          <label className="sr-only" htmlFor="feed-preview-university">
            Akışı görüntülenecek üniversite
          </label>
          <select
            id="feed-preview-university"
            name="universite"
            required
            defaultValue={selectedUniversityId ?? ""}
            className="h-10 min-w-0 rounded-xl border border-[#cfd8e6] bg-[#f8f9fc] px-3 text-sm font-semibold text-[#273550] outline-none transition focus:border-[#2457d6] focus:ring-2 focus:ring-[#2457d6]/20"
          >
            <option value="" disabled>Kampüs seç</option>
            {universities.map((university) => (
              <option key={university.id} value={university.id}>
                {university.name}{university.location ? ` · ${university.location}` : ""}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" className="h-10 rounded-xl font-bold">
            <Eye className="size-4" aria-hidden="true" />
            Akışı göster
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={managementHref} />}
            variant="outline"
            size="sm"
            className="h-10 rounded-xl font-bold"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Yönetime dön
          </Button>
        </form>
      </div>
    </section>
  );
}

export function AdminCampusFeedEmpty() {
  return (
    <section className="rounded-[28px] border border-dashed border-[#cbd5e4] bg-white/70 px-6 py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#e8efff] text-[#2457d6]">
        <Building2 className="size-7" aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-heading text-2xl font-bold tracking-[-0.035em] text-[#13213c]">
        Bir kampüs seç
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm font-medium leading-6 text-[#6e7b91]">
        Üniversiteyi seçtiğinde öğrencilerin o kampüste gördüğü güncel akış burada açılır.
      </p>
    </section>
  );
}

export function AdminCampusFeedList({
  preview,
  actionPath = "/yonetim/akis",
}: {
  preview: AdminCampusFeedPreview;
  actionPath?: "/akis" | "/yonetim/akis";
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className="min-w-0 space-y-4" aria-label={`${preview.university.name} kampüs akışı`}>
        <div className="rounded-[24px] border border-[#dbe3ef] bg-[#13213c] p-5 text-white sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#83a6ff]">
                Görüntülenen kampüs
              </p>
              <h2 className="mt-2 truncate font-heading text-2xl font-bold tracking-[-0.04em]">
                {preview.university.name}
              </h2>
              {preview.university.location && (
                <p className="mt-1 text-xs font-semibold text-white/55">{preview.university.location}</p>
              )}
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#bfe7d5] px-3 py-2 text-[10px] font-extrabold text-[#174f39]">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Yönetici önizlemesi
            </span>
          </div>
        </div>

        {preview.posts.map((post, index) => (
          <article
            id={post.id}
            key={post.id}
            className="scroll-mt-24 rounded-[22px] border border-[#dfe5ef] bg-white p-4 shadow-[0_10px_35px_rgba(38,55,88,.045)] sm:p-5"
          >
            <header className="flex items-start gap-3">
              <Avatar className="size-10 border border-[#dfe5ef]">
                <AvatarFallback className={`${toneClasses[post.tone]} text-[11px] font-extrabold`}>
                  {post.initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-[13px] font-extrabold text-[#13213c]">{post.author}</h3>
                  {post.kind && (
                    <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[10px] font-extrabold">
                      {post.kind}
                    </Badge>
                  )}
                  <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[9px] font-extrabold ${post.scope === "GLOBAL" ? "bg-[#efecff] text-[#6555c7]" : "bg-[#e8efff] text-[#2457d6]"}`}>
                    {post.scope === "GLOBAL" ? <Globe2 className="size-3" /> : <Building2 className="size-3" />}
                    {post.scope === "GLOBAL" ? "Tüm Kampüsler" : "Yerel"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[10px] font-semibold text-[#7b879c]">
                  {post.role} · {post.time}
                </p>
              </div>
              <span className="rounded-lg bg-[#f1f4f8] px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#7b879c]">
                Salt okunur
              </span>
            </header>

            <p className="mt-4 text-[14px] font-medium leading-6 text-[#33405a]">{post.content}</p>
            {post.imageUrl && (
              <Image
                src={post.imageUrl}
                alt="Paylaşıma eklenen görsel"
                width={960}
                height={540}
                unoptimized
                priority={index === 0}
                className="mt-4 max-h-80 w-full rounded-2xl object-cover"
              />
            )}
            {post.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-[#f1f4f8] px-2 py-1 font-mono text-[10px] font-semibold text-[#63708a]">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-4 flex items-center gap-4 border-t border-[#edf0f5] pt-3 text-xs font-semibold text-[#6e7b91]">
              <span className="inline-flex items-center gap-1.5"><Heart className="size-4" />{post.likes}</span>
              <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-4" />{post.replies}</span>
            </div>
          </article>
        ))}

        {preview.posts.length === 0 && (
          <section className="rounded-[22px] border border-dashed border-[#cfd7e4] bg-white/70 px-6 py-14 text-center">
            <Building2 className="mx-auto size-8 text-[#9aa5b7]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#33405a]">Bu kampüsün akışı henüz boş</h2>
            <p className="mx-auto mt-2 max-w-sm text-xs font-medium leading-5 text-[#7b879c]">
              Yerel veya kampüsler arası aktif bir paylaşım bulunmuyor.
            </p>
          </section>
        )}

        {preview.nextCursor && (
          <Button
            nativeButton={false}
            render={
              <Link
                href={`${actionPath}?universite=${encodeURIComponent(preview.university.id)}&imlec=${encodeURIComponent(preview.nextCursor)}`}
              />
            }
            variant="outline"
            className="w-full rounded-xl border-[#d7deea] bg-white py-5 text-xs font-extrabold"
          >
            Daha eski gönderileri göster
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        )}
      </section>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <section className="rounded-[22px] border border-[#dfe5ef] bg-white p-5">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Akış özeti</p>
          <dl className="mt-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#edf0f5] pb-3">
              <dt className="text-xs font-bold text-[#536078]">Yerel gönderi</dt>
              <dd className="font-mono text-sm font-bold text-[#2457d6]">{preview.localPostCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-xs font-bold text-[#536078]">Global gönderi</dt>
              <dd className="font-mono text-sm font-bold text-[#6555c7]">{preview.globalPostCount}</dd>
            </div>
          </dl>
        </section>
        <section className="rounded-[22px] bg-[#fff1c9] p-5 text-[#5f470d]">
          <Eye className="size-5" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-base font-bold">Öğrenci görünümü korunur</h2>
          <p className="mt-2 text-xs font-semibold leading-5 text-[#715a24]">
            Burada yaptığın gezinme profil üniversiteni değiştirmez ve kampüs adına etkileşim oluşturmaz.
          </p>
        </section>
      </aside>
    </div>
  );
}
