"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Search, Sparkles, UsersRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import type { CampusPerson } from "@/lib/people-types";

function normalize(value: string): string {
  return value.toLocaleLowerCase("tr-TR").trim();
}

function roleLabel(role: CampusPerson["campusRole"]): string {
  if (role === "STAFF") return "Akademik / idari personel";
  if (role === "GRADUATE") return "Mezun";
  return "Öğrenci";
}

export function PeopleDirectory({ people }: { people: CampusPerson[] }) {
  const [query, setQuery] = useState("");
  // Keep typing responsive: the input updates immediately while the (up to 120)
  // card grid re-filters at a lower priority against the deferred query.
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(() => {
    const needle = normalize(deferredQuery);
    if (!needle) return people;
    return people.filter((person) => normalize([
      person.name,
      person.headline,
      person.faculty,
      person.department,
      ...person.skills,
    ].join(" ")).includes(needle));
  }, [people, deferredQuery]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 rounded-[22px] border border-[#dfe5ef] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8792a6]" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="İsim, bölüm veya beceri ara"
            aria-label="Öğrencilerde ara"
            className="h-11 rounded-xl border-[#dfe5ef] bg-[#f7f9fc] pl-10 shadow-none"
          />
        </label>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">
          {filtered.length} kampüs profili
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((person) => (
            <Link
              key={person.id}
              href={`/ogrenciler/${encodeURIComponent(person.id)}`}
              className="group relative overflow-hidden rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.045)] transition-colors hover:border-[#b9c8e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]"
            >
              <div className="flex items-start gap-4">
                <Avatar className="size-12 border border-[#dfe5ef]">
                  {person.image && <AvatarImage src={person.image} alt="" />}
                  <AvatarFallback className="bg-[#e8efff] font-heading text-sm font-bold text-[#2457d6]">{person.initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate font-heading text-lg font-bold tracking-[-0.03em] text-[#13213c]">{person.name}</h2>
                    {person.campusMembershipStatus !== "SELF_DECLARED" && <BadgeCheck className="size-4 shrink-0 text-[#2457d6]" aria-label="Kampüs erişimi doğrulandı" />}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs font-semibold leading-5 text-[#63708a]">{person.headline}</p>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-[#9aa5b7] transition-colors group-hover:text-[#2457d6]" />
              </div>

              <div className="mt-5 border-t border-[#edf0f5] pt-4">
                <p className="truncate text-xs font-extrabold text-[#33405a]">{person.department}</p>
                <p className="mt-1 text-[10px] font-semibold text-[#8792a6]">{roleLabel(person.campusRole)}{person.graduationYear ? ` · ${person.graduationYear} hedef mezuniyet` : ""}</p>
              </div>

              {(person.sameDepartment || person.commonSkills.length > 0) && (
                <div className="mt-4 rounded-2xl bg-[#f5f7fb] p-3">
                  <p className="flex items-center gap-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#2457d6]"><Sparkles className="size-3.5" />Ortak zemin</p>
                  <p className="mt-2 text-[11px] font-bold leading-5 text-[#536078]">
                    {person.sameDepartment && "Aynı bölüm"}
                    {person.sameDepartment && person.commonSkills.length > 0 && " · "}
                    {person.commonSkills.length > 0 && `${person.commonSkills.slice(0, 3).join(", ")} ortak ilgi`}
                  </p>
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <section className="rounded-[24px] border border-dashed border-[#cfd7e4] bg-white/70 px-6 py-16 text-center">
          <UsersRound className="mx-auto size-9 text-[#2457d6]" />
          <h2 className="mt-3 font-heading text-lg font-bold text-[#33405a]">
            {people.length === 0 ? "Kampüsünde henüz başka profil yok" : "Aramana uygun profil yok"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs font-medium leading-5 text-[#7b879c]">
            {people.length === 0
              ? "Davet bağlantısını paylaşarak öğrenci ağını başlatabilirsin."
              : "Farklı bir isim, bölüm veya beceri deneyebilirsin."}
          </p>
        </section>
      )}
    </>
  );
}
