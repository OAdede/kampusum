"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenText,
  CalendarDays,
  ContactRound,
  Command as CommandIcon,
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

export function CommandSearch({ data }: { data: CampusSearchData }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const choose = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-10 w-10 justify-center rounded-xl border-[#dfe5ef] bg-white px-0 text-[#63708a] shadow-none hover:bg-[#edf1f7] sm:w-[280px] sm:justify-start sm:px-3"
      >
        <Search className="size-4" />
        <span className="hidden flex-1 text-left text-[13px] font-medium sm:block">
          Kampüste ara
        </span>
        <span className="hidden items-center gap-1 rounded-md border bg-[#f5f7fb] px-1.5 py-0.5 font-mono text-[10px] text-[#63708a] sm:flex">
          <CommandIcon className="size-2.5" />K
        </span>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Kampüste ara"
        description="Öğrenci, kaynak, etkinlik veya topluluk ara"
      >
        <CommandInput placeholder="İsim, ders kodu, etkinlik veya topluluk yaz…" />
        <CommandList>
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
        </CommandList>
      </CommandDialog>
    </>
  );
}
