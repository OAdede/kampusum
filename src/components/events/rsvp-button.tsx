"use client";

import { useState } from "react";
import { Check, LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { usePersistentSet } from "@/hooks/use-persistent-set";

interface RsvpButtonProps {
  eventId: string;
  compact?: boolean;
  initialRsvpIds?: string[];
}

export function RsvpButton({ eventId, compact = false, initialRsvpIds = [] }: RsvpButtonProps) {
  const { items, toggle } = usePersistentSet("kampusum-rsvps", initialRsvpIds);
  const [pending, setPending] = useState(false);
  const joined = items.has(eventId);
  const isAdminPreview = useAdminPreview();

  const handleClick = async () => {
    if (isAdminPreview) return;
    const nextJoined = !joined;
    toggle(eventId);
    setPending(true);
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(eventId)}/rsvp`, {
        method: nextJoined ? "PUT" : "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Katılım güncellenemedi.");
      toast.success(nextJoined ? "Etkinlik programına eklendi" : "Katılımın iptal edildi");
    } catch (error) {
      toggle(eventId);
      toast.error(error instanceof Error ? error.message : "Katılım güncellenemedi.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Button
      onClick={handleClick}
      disabled={pending || isAdminPreview}
      title={isAdminPreview ? "Öğrenci önizlemesinde katılım değiştirilemez" : undefined}
      variant={joined ? "secondary" : "default"}
      size={compact ? "sm" : "default"}
      className={`${compact ? "h-8 rounded-lg px-3 text-[11px]" : "rounded-xl"} gap-1.5 font-extrabold`}
    >
      {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : joined ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
      {isAdminPreview ? "Önizleme" : joined ? "Katılıyorum" : "Programa ekle"}
    </Button>
  );
}
