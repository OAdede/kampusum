"use client";

import { useState } from "react";
import { LoaderCircle, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";

// Persistent sign-out control. Clears the Auth.js database session + cookie via
// next-auth/react signOut and redirects to /giris. Callers omit it inside admin
// student preview so the actor's own session is never ended unexpectedly.
export function SignOutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);

  const handleSignOut = () => {
    if (pending) return;
    setPending(true);
    signOut({ redirectTo: "/giris" }).catch(() => {
      toast.error("Çıkış yapılamadı. Lütfen yeniden dene.");
      setPending(false);
    });
  };

  return (
    <button type="button" onClick={handleSignOut} disabled={pending} className={className}>
      {pending
        ? <LoaderCircle className="size-[18px] shrink-0 animate-spin" aria-hidden="true" />
        : <LogOut className="size-[18px] shrink-0" aria-hidden="true" />}
      {pending ? "Çıkış yapılıyor…" : "Çıkış yap"}
    </button>
  );
}
