"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyTextToClipboard } from "@/lib/clipboard";

export function InviteCampusButton({ universityName }: { universityName: string }) {
  const invite = async () => {
    const url = new URL("/", window.location.origin).toString();
    const text = `Kampüsüm'de ${universityName} öğrenci ağına katıl.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Kampüsüm", text, url });
        return;
      }
      if (await copyTextToClipboard(`${text} ${url}`)) {
        toast.success("Davet bağlantısı kopyalandı");
        return;
      }
      toast.error("Davet bağlantısı kopyalanamadı. Bağlantıyı elle paylaşabilirsin.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Davet bağlantısı hazırlanamadı.");
    }
  };

  return (
    <Button type="button" variant="outline" onClick={() => void invite()} className="rounded-xl border-[#cfd8e8] bg-white font-extrabold text-[#33405a] shadow-none">
      <Share2 className="size-4" />
      Kampüsüne davet et
    </Button>
  );
}
