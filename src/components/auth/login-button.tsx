"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { signIn } from "next-auth/react";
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
        void signIn("linkedin", { redirectTo: "/dashboard" });
        return;
      }

      if (demoReady) router.push("/dashboard?demo=1");
    });
  };

  return (
    <Button
      size="lg"
      onClick={handleLogin}
      disabled={pending || (!linkedInReady && !demoReady)}
      className={`h-13 rounded-2xl bg-[#0a66c2] px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_rgba(10,102,194,.22)] hover:bg-[#07559f] ${className || ""}`}
    >
      {pending ? (
        <LoaderCircle className="size-4 animate-spin" />
      ) : (
        <span className="grid size-5 place-items-center rounded bg-white font-sans text-[13px] font-black leading-none text-[#0a66c2]">in</span>
      )}
      {demoReady && !linkedInReady ? "Demo kampüse gir" : "LinkedIn ile giriş yap"}
      {!pending && <ArrowRight className="ml-1 size-4" />}
    </Button>
  );
}
