"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenText,
  CalendarDays,
  ContactRound,
  Command as CommandIcon,
  LoaderCircle,
  Search,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import type { CampusSearchData } from "@/lib/campus-data";

interface SearchEntry {
  id: string;
  label: string;
  detail: string;
  href: string;
}

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<CampusSearchData | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const startedRef = useRef(false);
  const router = useRouter();

  const loadSearchData = useCallback(async () => {
    startedRef.current = true;
    setStatus("loading");
    try {
      const response = await fetch("/api/search", { cache: "no-store" });
      const payload = (await response.json()) as { data?: CampusSearchData; error?: string };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Arama verileri yüklenemedi.");
      setData(payload.data);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  // Fetch the search index the first time the palette is opened (from any
  // trigger). A failure surfaces a manual retry rather than auto-refetching.
  const ensureLoaded = useCallback(() => {
    if (!startedRef.current) void loadSearchData();
  }, [loadSearchData]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
        ensureLoaded();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ensureLoaded]);

  const openSearch = () => {
    setOpen(true);
    ensureLoaded();
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) ensureLoaded();
  };

  const choose = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={openSearch}
        className="h-10 w-10 justify-center rounded-xl border-[#dfe5ef] bg-white px-0 text-[#63708a] shadow-none hover:bg-[#edf1f7] sm:w-[280px] sm:justify-start sm:px-3"
      >
        <Search className="size-4" />
        <span className="sr-only sm:hidden">Kampüste ara</span>
        <span className="hidden flex-1 text-left text-[13px] font-medium sm:block">
          Kampüste ara
        </span>
        <span className="hidden items-center gap-1 rounded-md border bg-[#f5f7fb] px-1.5 py-0.5 font-mono text-[10px] text-[#63708a] sm:flex">
          <CommandIcon className="size-2.5" />K
        </span>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Kampüste ara"
        description="Öğrenci, kaynak, etkinlik veya topluluk ara"
      >
        <CommandInput placeholder="İsim, ders kodu, etkinlik veya topluluk yaz…" />
        <CommandList>
          {status === "ready" && data ? (
            <>
              <CommandEmpty>Aramana uygun bir sonuç bulunamadı.</CommandEmpty>
              <CommandGroup heading="Öğrenciler">
                {data.people.map((item: SearchEntry) => (
                  <CommandItem key={item.id} value={`${item.label} ${item.detail}`} onSelect={() => choose(item.href)}>
                    <ContactRound className="size-4 text-[#2457d6]" />
                    <span>{item.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{item.detail}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Kaynaklar">
                {data.resources.map((item: SearchEntry) => (
                  <CommandItem key={item.id} value={`${item.label} ${item.detail}`} onSelect={() => choose(item.href)}>
                    <BookOpenText className="size-4 text-[#2457d6]" />
                    <span>{item.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{item.detail}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Etkinlikler">
                {data.events.map((item: SearchEntry) => (
                  <CommandItem key={item.id} value={`${item.label} ${item.detail}`} onSelect={() => choose(item.href)}>
                    <CalendarDays className="size-4 text-[#f26b5b]" />
                    <span>{item.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{item.detail}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Topluluklar">
                {data.communities.map((item: SearchEntry) => (
                  <CommandItem key={item.id} value={`${item.label} ${item.detail}`} onSelect={() => choose(item.href)}>
                    <UsersRound className="size-4 text-[#62b48d]" />
                    <span>{item.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{item.detail}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : status === "error" ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-semibold text-[#a23e32]">Arama verileri yüklenemedi.</p>
              <button
                type="button"
                onClick={() => void loadSearchData()}
                className="mt-2 rounded-md px-2 py-1 font-mono text-[11px] font-bold text-[#2457d6] hover:bg-[#edf3ff] focus-visible:outline-2 focus-visible:outline-[#2457d6]"
              >
                Yeniden dene
              </button>
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-xs font-semibold text-[#63708a]" aria-live="polite">
              <LoaderCircle className="mx-auto size-4 animate-spin text-[#2457d6]" aria-hidden="true" />
              <span className="mt-2 block">Arama hazırlanıyor…</span>
            </div>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
