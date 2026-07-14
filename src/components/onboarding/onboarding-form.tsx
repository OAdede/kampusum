"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, GraduationCap, LoaderCircle, Search, ShieldCheck, UserRoundCheck } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Viewer } from "@/lib/mock-data";

interface UniversityOption {
  externalId: number;
  name: string;
  location: string | null;
}

interface OnboardingFormProps {
  viewer: Viewer;
  universities: UniversityOption[];
}

const roleOptions = [
  { value: "STUDENT", label: "Öğrenciyim" },
  { value: "GRADUATE", label: "Mezunum" },
  { value: "STAFF", label: "Akademik / idari personelim (doğrulanmamış beyan)" },
] as const;

export function OnboardingForm({ viewer, universities }: OnboardingFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [query, setQuery] = useState("");
  const [universityExternalId, setUniversityExternalId] = useState<number | null>(null);
  const [campusRole, setCampusRole] = useState<(typeof roleOptions)[number]["value"]>("STUDENT");
  const [faculty, setFaculty] = useState("");
  const [department, setDepartment] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  const shownUniversities = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("tr-TR");
    if (!normalized) return universities.slice(0, 24);
    return universities
      .filter((university) =>
        `${university.name} ${university.location || ""}`.toLocaleLowerCase("tr-TR").includes(normalized),
      )
      .slice(0, 40);
  }, [query, universities]);

  const selectedUniversity = universities.find((university) => university.externalId === universityExternalId);

  const continueToProfile = () => {
    if (!selectedUniversity) {
      toast.error("Devam etmek için üniversiteni seç.");
      return;
    }
    setStep(2);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!universityExternalId) return;
    setSaving(true);

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          universityExternalId,
          campusRole,
          faculty,
          department,
          graduationYear: graduationYear ? Number(graduationYear) : null,
          termsAccepted,
          privacyAccepted,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Kampüs profilin oluşturulamadı.");
      toast.success("Kampüsün hazır. Hoş geldin!");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kampüs profilin oluşturulamadı.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-dvh bg-[#f5f7fb] px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-[1120px]">
        <div className="flex items-center justify-between">
          <BrandMark />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">
            Kurulum {step}/2
          </span>
        </div>

        <div className="mt-7 grid overflow-hidden rounded-[30px] border border-[#dfe5ef] bg-white shadow-[0_24px_70px_rgba(38,55,88,.09)] lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="relative overflow-hidden bg-[#13213c] p-7 text-white sm:p-9">
            <div className="absolute -right-16 -top-20 size-64 rounded-full border-[42px] border-white/[0.045]" />
            <div className="relative">
              <span className="grid size-11 place-items-center rounded-2xl bg-white/10 text-[#f5b942]">
                <UserRoundCheck className="size-5" />
              </span>
              <p className="mt-8 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#83a6ff]">
                LinkedIn’den gelenler
              </p>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.055] p-3.5">
                <Avatar className="size-11 border border-white/15">
                  {viewer.image && <AvatarImage src={viewer.image} alt="" />}
                  <AvatarFallback className="bg-[#2457d6] text-xs font-bold text-white">{viewer.initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{viewer.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-white/45">{viewer.email || "E-posta paylaşılmadı"}</p>
                </div>
              </div>
              <div className="mt-7 space-y-4 text-xs font-semibold leading-5 text-white/58">
                <p className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#62b48d]" />Adın ve profil fotoğrafın hesabına eklenir.</p>
                <p className="flex gap-2.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#62b48d]" />LinkedIn şifren hiçbir zaman Kampüsüm’e gelmez.</p>
                <p className="flex gap-2.5"><GraduationCap className="mt-0.5 size-4 shrink-0 text-[#f5b942]" />LinkedIn okul bilgisi vermediği için kampüsünü sen seçersin.</p>
              </div>
            </div>
          </aside>

          <section className="p-6 sm:p-9 lg:p-11">
            {step === 1 ? (
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Kampüs seçimi</p>
                <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c] sm:text-4xl">Hangi kampüstesin?</h1>
                <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-[#63708a]">Akışın, etkinliklerin ve kaynakların yalnızca seçtiğin üniversiteye göre hazırlanır.</p>

                <div className="relative mt-7">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8490a5]" />
                  <Input value={query} onChange={(event) => setQuery(event.target.value)} autoFocus placeholder="Üniversite veya şehir ara" className="h-12 rounded-xl bg-[#f8f9fc] pl-10" />
                </div>

                <div className="mt-3 max-h-[330px] space-y-2 overflow-y-auto pr-1" role="listbox" aria-label="Üniversiteler">
                  {shownUniversities.map((university) => {
                    const selected = university.externalId === universityExternalId;
                    return (
                      <button
                        key={university.externalId}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => setUniversityExternalId(university.externalId)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#83a6ff]/35 ${selected ? "border-[#2457d6] bg-[#edf3ff]" : "border-[#e4e9f1] hover:border-[#b9c9e7] hover:bg-[#f8faff]"}`}
                      >
                        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${selected ? "bg-[#2457d6] text-white" : "bg-[#eef1f6] text-[#63708a]"}`}>
                          {selected ? <Check className="size-4" /> : <GraduationCap className="size-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-extrabold text-[#273550]">{university.name}</span>
                          {university.location && <span className="mt-0.5 block text-[10px] font-semibold text-[#8792a6]">{university.location}</span>}
                        </span>
                      </button>
                    );
                  })}
                  {shownUniversities.length === 0 && <p className="rounded-xl border border-dashed border-[#cfd7e4] px-4 py-8 text-center text-xs font-bold text-[#7b879c]">Bu aramayla eşleşen kurum bulunamadı.</p>}
                </div>

                <Button type="button" onClick={continueToProfile} className="mt-6 h-11 rounded-xl px-5 text-xs font-extrabold">Devam et</Button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <button type="button" onClick={() => setStep(1)} className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#2457d6] hover:underline">← Kampüsü değiştir</button>
                <h1 className="mt-3 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c] sm:text-4xl">Akışını kişiselleştirelim.</h1>
                <p className="mt-3 text-sm font-medium leading-6 text-[#63708a]"><strong className="text-[#33405a]">{selectedUniversity?.name}</strong> içindeki doğru insanları ve kaynakları gösterebilmemiz için birkaç bilgi daha gerekli.</p>

                <div className="mt-7 grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="campus-role">Kampüsteki durumun</Label>
                    <select id="campus-role" value={campusRole} onChange={(event) => setCampusRole(event.target.value as typeof campusRole)} className="h-10 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50">
                      {roleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="department">Bölüm / program</Label>
                    <Input id="department" required minLength={2} maxLength={120} value={department} onChange={(event) => setDepartment(event.target.value)} placeholder="Örn. Bilgisayar Mühendisliği" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2"><Label htmlFor="faculty">Fakülte <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id="faculty" maxLength={120} value={faculty} onChange={(event) => setFaculty(event.target.value)} placeholder="Mühendislik Fakültesi" /></div>
                    <div className="grid gap-2"><Label htmlFor="graduation-year">{campusRole === "GRADUATE" ? "Mezuniyet yılı" : "Hedef mezuniyet yılı"} <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id="graduation-year" type="number" min={1950} max={2100} value={graduationYear} onChange={(event) => setGraduationYear(event.target.value)} placeholder="2028" /></div>
                  </div>
                </div>

                <div className="mt-6 space-y-3 rounded-2xl border border-[#e3e8f0] bg-[#f8f9fc] p-4">
                  <label className="flex items-start gap-3 text-xs font-semibold leading-5 text-[#5f6c83]"><input type="checkbox" required checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} className="mt-1 size-4 accent-[#2457d6]" /><span><Link href="/kullanim-kosullari" target="_blank" className="font-extrabold text-[#2457d6] hover:underline">Kullanım koşullarını</Link> ve <Link href="/topluluk-kurallari" target="_blank" className="font-extrabold text-[#2457d6] hover:underline">topluluk kurallarını</Link> okudum, kabul ediyorum.</span></label>
                  <label className="flex items-start gap-3 text-xs font-semibold leading-5 text-[#5f6c83]"><input type="checkbox" required checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="mt-1 size-4 accent-[#2457d6]" /><span><Link href="/gizlilik" target="_blank" className="font-extrabold text-[#2457d6] hover:underline">Gizlilik açıklamasını</Link> okudum ve kişisel verilerimin bu kapsamda işlenmesini kabul ediyorum.</span></label>
                </div>

                <Button type="submit" disabled={saving || !termsAccepted || !privacyAccepted} className="mt-6 h-11 rounded-xl px-5 text-xs font-extrabold">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}{saving ? "Kampüs hazırlanıyor…" : "Kampüsüme katıl"}</Button>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
