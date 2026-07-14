"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}

export function InviteCampusButton({ universityName }: { universityName: string }) {
  const invite = async () => {
    const url = new URL("/", window.location.origin).toString();
    const text = `Kampüsüm'de ${universityName} öğrenci ağına katıl.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Kampüsüm", text, url });
        return;
      }
      await copyText(`${text} ${url}`);
      toast.success("Davet bağlantısı kopyalandı");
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
