"use client";

import { FormEvent, useDeferredValue, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  BookOpenText,
  Download,
  FileText,
  Link2,
  LoaderCircle,
  Plus,
  Search,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { usePersistentSet } from "@/hooks/use-persistent-set";
import { useResourceUpload } from "@/hooks/use-resource-upload";
import type { ResourceItem } from "@/lib/mock-data";
import { ReportButton } from "@/components/moderation/report-button";
import { ManageResourceActions } from "@/components/resources/manage-resource-actions";
import { useConsumedOpenFlag } from "@/hooks/use-consumed-open-flag";

const filters = ["Tümü", "Ders notu", "Sunum", "Çıkmış soru", "Bağlantı"];
const categoryMap = {
  "Ders notu": "NOTE",
  Sunum: "SLIDE",
  "Çıkmış soru": "EXAM",
  Bağlantı: "LINK",
} as const;

interface ResourceLibraryProps {
  initialOpen?: boolean;
  initialResources: ResourceItem[];
  initialSavedIds: string[];
  initialNextCursor: string | null;
  viewerName: string;
}

interface ResourceFormState {
  title: string;
  description: string;
  courseCode: string;
  category: keyof typeof categoryMap;
  url: string;
}

const initialForm: ResourceFormState = {
  title: "",
  description: "",
  courseCode: "",
  category: "Ders notu",
  url: "",
};

function readableFileSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ResourceLibrary({ initialOpen = false, initialResources, initialSavedIds, initialNextCursor, viewerName }: ResourceLibraryProps) {
  const [resources, setResources] = useState(initialResources);
  const [savedIds, setSavedIds] = useState(initialSavedIds);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "LOCAL" | "GLOBAL">("ALL");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tümü");
  const [open, setOpen] = useState(initialOpen);
  useConsumedOpenFlag("yeni", initialOpen);
  const [form, setForm] = useState<ResourceFormState>(initialForm);
  const [file, setFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingResourceId, setPendingResourceId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { items: saved, toggle: toggleSaved } = usePersistentSet("kampusum-resources", savedIds);
  const { upload, isUploading, progress } = useResourceUpload();
  const isAdminPreview = useAdminPreview();
  // Keep the search field responsive; defer the list re-filter behind typing.
  const deferredQuery = useDeferredValue(query);

  const shown = useMemo(() => {
    const normalized = deferredQuery.toLocaleLowerCase("tr-TR");
    return resources.filter((resource) => {
      const matchesFilter = filter === "Tümü" || resource.category === filter;
      const matchesScope = scopeFilter === "ALL" || (resource.scope || "LOCAL") === scopeFilter;
      const haystack = `${resource.title} ${resource.courseCode} ${resource.author} ${resource.tags.join(" ")}`.toLocaleLowerCase("tr-TR");
      return matchesFilter && matchesScope && haystack.includes(normalized);
    });
  }, [filter, deferredQuery, resources, scopeFilter]);

  const resetDialog = (nextOpen: boolean) => {
    if (isAdminPreview && nextOpen) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      setForm(initialForm);
      setFile(null);
    }
  };

  const openResource = async (resource: ResourceItem) => {
    if (isAdminPreview) return;
    setPendingResourceId(resource.id);
    try {
      const response = await fetch(`/api/resources/${encodeURIComponent(resource.id)}/download`, { method: "POST" });
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok) {
        const payload = contentType.includes("application/json")
          ? await response.json() as { error?: string }
          : {};
        throw new Error(payload.error || "Kaynak açılamadı.");
      }

      if (!contentType.includes("application/json")) {
        const blobUrl = URL.createObjectURL(await response.blob());
        const fallbackExtension = resource.fileType.split(/[ ·]/)[0]?.toLocaleLowerCase("tr-TR") || "bin";
        let fileName = `${resource.courseCode}-${resource.title}.${fallbackExtension}`
          .replace(/[^a-zA-Z0-9ğüşöçıİĞÜŞÖÇ._-]+/g, "-");
        const encodedFileName = response.headers.get("x-file-name");
        if (encodedFileName) {
          try {
            fileName = decodeURIComponent(encodedFileName);
          } catch {
            // Keep the safe fallback name when the header cannot be decoded.
          }
        }

        const anchor = document.createElement("a");
        anchor.href = blobUrl;
        anchor.download = fileName;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1_000);
        setResources((current) => current.map((item) => item.id === resource.id ? { ...item, downloads: item.downloads + 1 } : item));
        toast.success("Kaynak indirildi");
        return;
      }

      const payload = (await response.json()) as { data?: { url?: string | null } };
      const url = payload.data?.url || resource.url;
      if (url) {
        const anchor = document.createElement("a");
        anchor.href = url;
        if (resource.category === "Bağlantı") {
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
        } else {
          anchor.download = "";
        }
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setResources((current) => current.map((item) => item.id === resource.id ? { ...item, downloads: item.downloads + 1 } : item));
        toast.success(resource.category === "Bağlantı" ? "Bağlantı yeni sekmede açıldı" : "Kaynak indirildi");
        return;
      }

      const content = `${resource.title}\n\n${resource.description}\n\nDers: ${resource.courseCode}\nPaylaşan: ${resource.author}`;
      const fileUrl = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = fileUrl;
      anchor.download = `${resource.courseCode}-${resource.title}`.replace(/[^a-zA-Z0-9ğüşöçıİĞÜŞÖÇ-]+/g, "-") + ".txt";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(fileUrl);
      toast.success("Kaynak indirildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kaynak açılamadı.");
    } finally {
      setPendingResourceId(null);
    }
  };

  const changeBookmark = async (resourceId: string, isSaved: boolean) => {
    if (isAdminPreview) return;
    const nextSaved = !isSaved;
    toggleSaved(resourceId);
    setPendingResourceId(resourceId);
    try {
      const response = await fetch(`/api/resources/${encodeURIComponent(resourceId)}/bookmark`, {
        method: nextSaved ? "PUT" : "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Kaynak kaydedilemedi.");
      toast.success(nextSaved ? "Kaynak kaydedildi" : "Kaydedilenlerden çıkarıldı");
    } catch (error) {
      toggleSaved(resourceId);
      toast.error(error instanceof Error ? error.message : "Kaynak kaydedilemedi.");
    } finally {
      setPendingResourceId(null);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file && !form.url.trim()) {
      toast.error("Bir dosya veya bağlantı ekle.");
      return;
    }

    setIsSaving(true);
    try {
      const uploaded = file ? await upload(file) : null;
      const payload = {
        title: form.title,
        description: form.description,
        courseCode: form.courseCode,
        category: categoryMap[form.category],
        fileUrl: uploaded?.fileUrl,
        storedObjectId: uploaded?.storedObjectId,
        fileName: uploaded?.fileName,
        fileSize: uploaded?.fileSize,
        mimeType: uploaded?.mimeType,
        tags: [form.courseCode.toLocaleLowerCase("tr-TR")].filter(Boolean),
        url: form.url || undefined,
        rightsConfirmed: true,
      };

      const response = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string; data?: { id?: string } };
      if (!response.ok) throw new Error(result.error || "Kaynak kaydedilemedi.");

      const item: ResourceItem = {
        id: result.data?.id || `local-${crypto.randomUUID()}`,
        ownerId: "current-viewer",
        title: form.title,
        description: form.description,
        courseCode: form.courseCode.toLocaleUpperCase("tr-TR"),
        category: form.category,
        author: viewerName,
        time: "Şimdi",
        fileType: file
          ? `${file.name.split(".").pop()?.toUpperCase()} · ${readableFileSize(file.size)}`
          : "Bağlantı",
        downloads: 0,
        tags: [form.courseCode.toLocaleLowerCase("tr-TR")].filter(Boolean),
        url: form.url || uploaded?.fileUrl,
        rawCategory: categoryMap[form.category],
        canManage: true,
        scope: "LOCAL",
      };

      setResources((current) => [item, ...current]);
      resetDialog(false);
      toast.success("Kaynak kampüs kütüphanesine eklendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kaynak kaydedilemedi.");
    } finally {
      setIsSaving(false);
    }
  };

  const loadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const response = await fetch(`/api/resources?cursor=${encodeURIComponent(nextCursor)}`, { cache: "no-store" });
      const payload = (await response.json()) as {
        error?: string;
        data?: { resources: ResourceItem[]; savedIds: string[]; nextCursor: string | null };
      };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Kaynakların devamı yüklenemedi.");
      setResources((current) => {
        const known = new Set(current.map((item) => item.id));
        return [...current, ...payload.data!.resources.filter((item) => !known.has(item.id))];
      });
      setSavedIds((current) => [...new Set([...current, ...payload.data!.savedIds])]);
      setNextCursor(payload.data.nextCursor);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kaynakların devamı yüklenemedi.");
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8490a5]" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ders kodu, başlık veya etiket ara" className="h-11 rounded-xl bg-white pl-10" />
        </div>
        <Button disabled={isAdminPreview} title={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : undefined} onClick={() => setOpen(true)} className="h-11 rounded-xl px-4 text-xs font-extrabold"><Plus className="size-4" />{isAdminPreview ? "Salt okunur" : "Kaynak paylaş"}</Button>
      </div>

      {/* Two filter axes used to sit in one row, each starting with a button
          labelled "Tümü" — visually identical, different meaning. Each axis is
          now a named group so the label reads as "Kapsam: Tümü" / "Tür: Tümü". */}
      <div className="mb-5 grid gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kaynak kapsamı">
          <span className="self-center font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">Kapsam</span>
          {([
            { value: "ALL", label: "Tümü" },
            { value: "LOCAL", label: "Kampüsüm" },
            { value: "GLOBAL", label: "Tüm Kampüsler" },
          ] as const).map((option) => (
            <Button key={option.value} variant={scopeFilter === option.value ? "default" : "outline"} size="sm" onClick={() => setScopeFilter(option.value)} aria-pressed={scopeFilter === option.value} className="h-9 rounded-xl px-3.5 text-[11px] font-extrabold">{option.label}</Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kaynak türü">
          <span className="self-center font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#7b879c]">Tür</span>
          {filters.map((item) => (
            <Button key={item} variant={filter === item ? "default" : "outline"} size="sm" onClick={() => setFilter(item)} aria-pressed={filter === item} className="h-9 rounded-xl px-3.5 text-[11px] font-extrabold">{item}</Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {shown.map((resource) => {
          const isSaved = saved.has(resource.id);
          const isLink = resource.category === "Bağlantı";
          return (
            <article id={`resource-${resource.id}`} key={resource.id} className="group scroll-mt-24 rounded-[22px] border border-[#dfe5ef] bg-white p-5 shadow-[0_10px_35px_rgba(38,55,88,.04)] transition-transform hover:-translate-y-0.5 target:ring-2 target:ring-[#2457d6]">
              <div className="flex items-start gap-4">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${isLink ? "bg-[#e5f6ee] text-[#2d8a62]" : "bg-[#e8efff] text-[#2457d6]"}`}>{isLink ? <Link2 className="size-5" /> : <FileText className="size-5" />}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><Badge variant="secondary" className="h-5 rounded-md px-1.5 font-mono text-[9px]">{resource.courseCode}</Badge><span className="text-[9px] font-bold uppercase tracking-wider text-[#8792a6]">{resource.category}</span>{resource.scope === "GLOBAL" && <span className="rounded-md bg-[#e8efff] px-1.5 py-1 font-mono text-[8px] font-bold uppercase tracking-wider text-[#2457d6]">Tüm Kampüsler</span>}</div>
                  <h2 className="mt-2 text-balance font-heading text-[16px] font-bold leading-5 tracking-[-0.025em] text-[#13213c]">{resource.title}</h2>
                </div>
                <Button variant="ghost" size="icon" aria-pressed={isSaved} title={isAdminPreview ? "Öğrenci önizlemesinde kaynak kaydedilemez" : undefined} disabled={isAdminPreview || pendingResourceId === resource.id} onClick={() => void changeBookmark(resource.id, isSaved)} className={`-mr-2 -mt-2 size-9 rounded-xl ${isSaved ? "text-[#2457d6]" : "text-[#8290a6]"}`}>{pendingResourceId === resource.id ? <LoaderCircle className="size-4 animate-spin" /> : <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} />}<span className="sr-only">{isSaved ? "Kaydedilenlerden çıkar" : "Kaydet"}</span></Button>
              </div>
              <p className="mt-3 min-h-10 text-xs font-medium leading-5 text-[#63708a]">{resource.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{resource.tags.map((tag) => <span key={tag} className="rounded-md bg-[#f1f4f8] px-2 py-1 font-mono text-[9px] text-[#6f7c92]">#{tag}</span>)}</div>
              <div className="mt-5 flex items-center justify-between border-t border-[#edf0f5] pt-4">
                <div><p className="text-[10px] font-extrabold text-[#3d4961]">{resource.author}</p><p className="mt-0.5 font-mono text-[8px] text-[#8c96a8]">{resource.time} · {resource.fileType}</p></div>
                <div className="flex items-center gap-1">{!isAdminPreview && (resource.canManage ? <ManageResourceActions resource={resource} onUpdated={(updated) => setResources((current) => current.map((item) => item.id === updated.id ? updated : item))} onDeleted={(resourceId) => setResources((current) => current.filter((item) => item.id !== resourceId))} /> : <ReportButton subjectType="RESOURCE" subjectId={resource.id} subjectLabel={resource.title} />)}<Button variant="outline" size="sm" title={isAdminPreview ? "İndirme ve sayaç değişiklikleri önizlemede kapalıdır" : undefined} disabled={isAdminPreview || pendingResourceId === resource.id} onClick={() => void openResource(resource)} className="h-8 rounded-lg px-3 text-[11px] font-extrabold">{pendingResourceId === resource.id ? <LoaderCircle className="size-3.5 animate-spin" /> : isLink ? <Link2 className="size-3.5" /> : <Download className="size-3.5" />}{isAdminPreview ? "Önizleme" : isLink ? "Aç" : "İndir"}</Button></div>
              </div>
            </article>
          );
        })}
      </div>

      {shown.length === 0 && <div className="rounded-[24px] border border-dashed border-[#cfd7e4] bg-white/60 px-6 py-16 text-center"><BookOpenText className="mx-auto size-8 text-[#9aa5b7]" /><p className="mt-3 text-sm font-bold text-[#33405a]">{resources.length === 0 ? "Kampüs kütüphanesi henüz boş" : "Bu aramayla eşleşen kaynak yok."}</p>{resources.length === 0 && <><p className="mx-auto mt-2 max-w-sm text-xs font-medium leading-5 text-[#7b879c]">{isAdminPreview ? "Öğrenciler kaynak paylaştığında bu raf dolmaya başlar." : "Kendi hazırladığın notu, sunumu veya yararlı bir bağlantıyı paylaşarak ilk rafı sen doldurabilirsin."}</p>{!isAdminPreview && <Button onClick={() => setOpen(true)} className="mt-4 rounded-xl text-xs font-extrabold"><Plus className="size-4" />İlk kaynağı paylaş</Button>}</>}</div>}

      {nextCursor && (
        <Button type="button" variant="outline" onClick={() => void loadMore()} disabled={isLoadingMore} className="mt-5 w-full rounded-xl bg-white py-5 text-xs font-extrabold">
          {isLoadingMore && <LoaderCircle className="size-4 animate-spin" />}
          {isLoadingMore ? "Yükleniyor…" : "Daha fazla kaynak yükle"}
        </Button>
      )}

      <Dialog open={!isAdminPreview && open} onOpenChange={resetDialog}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] sm:max-w-[560px]">
          <form onSubmit={submit}>
            <DialogHeader>
              <DialogTitle className="font-heading text-xl tracking-[-0.03em]">Kampüse kaynak bırak</DialogTitle>
              <DialogDescription>Notunu, sunumunu veya yararlı bir bağlantıyı ders arkadaşlarınla paylaş.</DialogDescription>
            </DialogHeader>

            <div className="mt-5 grid gap-4">
              <div className="grid gap-2"><Label htmlFor="resource-title">Başlık</Label><Input id="resource-title" required minLength={3} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Örn. Yapay Zekâ final özeti" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2"><Label htmlFor="course-code">Ders kodu <span className="font-normal text-muted-foreground">(bağlantılarda isteğe bağlı)</span></Label><Input id="course-code" required={form.category !== "Bağlantı"} value={form.courseCode} onChange={(event) => setForm((current) => ({ ...current, courseCode: event.target.value }))} placeholder="BIL-312" /></div>
                <div className="grid gap-2"><Label htmlFor="resource-category">Tür</Label><select id="resource-category" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as ResourceFormState["category"] }))} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50">{Object.keys(categoryMap).map((category) => <option key={category}>{category}</option>)}</select></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="resource-description">Açıklama</Label><Textarea id="resource-description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Bu kaynağın içeriğini kısaca anlat" className="min-h-20 resize-none" /></div>
              <div className="grid gap-2"><Label htmlFor="resource-url">Bağlantı <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id="resource-url" type="url" value={form.url} onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))} placeholder="https://" /></div>

              <div>
                {/* The visible label has to name the control that actually opens
                    the picker; the real <input type="file"> is sr-only. */}
                <span id="resource-file-label" className="text-sm font-medium">Dosya</span>
                <button type="button" aria-labelledby="resource-file-label resource-file-state" onClick={() => fileInputRef.current?.click()} className="mt-2 flex w-full flex-col items-center rounded-2xl border border-dashed border-[#bfc9d9] bg-[#f7f9fc] px-5 py-6 text-center transition-colors hover:border-[#2457d6] hover:bg-[#f1f5ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6]">
                  <span className="grid size-10 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]"><UploadCloud className="size-5" /></span>
                  <span id="resource-file-state" className="mt-3 text-xs font-extrabold text-[#33405a]">{file ? file.name : "Dosya seç veya buraya bırak"}</span>
                  <span className="mt-1 text-[10px] font-semibold text-[#8792a6]">PDF, DOCX, PPTX, TXT veya görsel · en fazla 4 MB</span>
                </button>
                <input ref={fileInputRef} type="file" className="sr-only" accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp" onChange={(event) => setFile(event.target.files?.[0] || null)} />
              </div>

              {progress > 0 && <div><div className="mb-2 flex justify-between text-[10px] font-bold text-muted-foreground"><span>Dosya yükleniyor</span><span>%{progress}</span></div><Progress value={progress} className="h-1.5" /></div>}
              <label className="flex items-start gap-3 rounded-xl border border-[#e3e8f0] bg-[#f8f9fc] p-3 text-[10px] font-semibold leading-5 text-[#63708a]"><input type="checkbox" required className="mt-0.5 size-4 accent-[#2457d6]" /><span>Bu dosya veya bağlantıyı paylaşma hakkım olduğunu; kişisel veri, korsan içerik ya da sınav güvenliğini ihlal eden belge içermediğini onaylıyorum.</span></label>
            </div>

            <DialogFooter className="mt-6">
              <Button type="button" variant="ghost" onClick={() => resetDialog(false)}>Vazgeç</Button>
              <Button type="submit" disabled={isSaving || isUploading} className="font-extrabold">{isSaving || isUploading ? "Kaydediliyor…" : "Kaynağı paylaş"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
