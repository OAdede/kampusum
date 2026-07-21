"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function AdminStudentPreviewLaunch({
  universityId,
  universityName,
}: {
  universityId: string;
  universityName: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const launch = async () => {
    if (pending) return;
    setPending(true);
    try {
      const response = await fetch("/api/admin/student-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ universityId }),
      });
      const payload = (await response.json()) as {
        error?: string;
        data?: { href?: string };
      };
      if (!response.ok) throw new Error(payload.error || "Öğrenci görünümü açılamadı.");
      toast.success(`${universityName} öğrenci görünümü açılıyor`);
      router.push(payload.data?.href || "/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Öğrenci görünümü açılamadı.");
      setPending(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      onClick={() => void launch()}
      disabled={pending}
      className="h-10 rounded-xl bg-[#13213c] font-bold text-white hover:bg-[#1d3158]"
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Eye className="size-4" aria-hidden="true" />}
      {pending ? "Açılıyor…" : "Öğrenci görünümü"}
    </Button>
  );
}
