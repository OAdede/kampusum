"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FlaskConical, LoaderCircle } from "lucide-react";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface LoginButtonProps {
  linkedInReady: boolean;
  demoReady: boolean;
  className?: string;
}

export function LoginButton({ linkedInReady, demoReady, className }: LoginButtonProps) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const handleLogin = () => {
    startTransition(() => {
      if (linkedInReady) {
        signIn("linkedin", { redirectTo: "/dashboard" }).catch(() => {
          toast.error("LinkedIn girişi başlatılamadı. Lütfen yeniden dene.");
        });
        return;
      }

      // The demo viewer is resolved server-side from ALLOW_DEMO_MODE, so no
      // query flag is needed (nothing ever read ?demo=1).
      if (demoReady) router.push("/dashboard");
    });
  };

  return (
    <Button
      size="lg"
      onClick={handleLogin}
      disabled={pending || (!linkedInReady && !demoReady)}
      className={`h-13 min-w-0 rounded-2xl bg-[#0a66c2] px-4 text-[14px] font-bold text-white shadow-[0_12px_28px_rgba(10,102,194,.22)] hover:bg-[#07559f] sm:px-5 ${className || ""}`}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : demoReady && !linkedInReady ? (
        <FlaskConical className="size-4" aria-hidden="true" />
      ) : (
        <span className="grid size-5 place-items-center rounded bg-white font-sans text-[13px] font-black leading-none text-[#0a66c2]">in</span>
      )}
      <span className="min-w-0 truncate">
        {demoReady && !linkedInReady ? "Tanıtım kampüsüne gir" : "LinkedIn ile giriş yap"}
      </span>
      {!pending && <ArrowRight className="ml-1 size-4" />}
    </Button>
  );
}
