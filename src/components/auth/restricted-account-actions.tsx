"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function RestrictedAccountActions() {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      onClick={() => startTransition(() => void signOut({ redirectTo: "/" }))}
      className="mt-6 rounded-xl bg-white font-extrabold"
    >
      <LogOut className="size-4" />
      {pending ? "Çıkış yapılıyor…" : "Başka hesapla devam et"}
    </Button>
  );
}

