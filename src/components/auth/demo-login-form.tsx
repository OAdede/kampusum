"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DemoStudentAccountId } from "@/lib/demo-students";

export interface DemoLoginAccountOption {
  id: DemoStudentAccountId;
  name: string;
  university: string;
  department: string;
  code: string;
}

interface DemoLoginFormProps {
  accounts: DemoLoginAccountOption[];
  configured: boolean;
}

export function DemoLoginForm({ accounts, configured }: DemoLoginFormProps) {
  const [accountId, setAccountId] = useState<DemoStudentAccountId>(accounts[0]?.id || "sdu");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || !configured) return;
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/demo-login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, password }),
      });
      const payload = (await response.json()) as {
        error?: string;
        data?: { href?: string };
      };
      if (!response.ok) throw new Error(payload.error || "Tanıtım hesabına giriş yapılamadı.");
      window.location.assign(payload.data?.href || "/dashboard");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Tanıtım hesabına giriş yapılamadı.",
      );
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-7">
      <fieldset disabled={pending || !configured}>
        <legend className="text-xs font-extrabold uppercase tracking-[0.13em] text-[#63708a]">
          Öğrenci hesabını seç
        </legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {accounts.map((account) => {
            const selected = account.id === accountId;
            return (
              <label
                key={account.id}
                className={`relative cursor-pointer rounded-2xl border p-4 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#2457d6] ${
                  selected
                    ? "border-[#2457d6] bg-[#edf3ff]"
                    : "border-[#dfe5ef] bg-white hover:border-[#aab8d1]"
                }`}
              >
                <input
                  type="radio"
                  name="demoAccount"
                  value={account.id}
                  checked={selected}
                  onChange={() => {
                    setAccountId(account.id);
                    setError(null);
                  }}
                  className="sr-only"
                />
                <span className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#2457d6]">
                    {account.code}
                  </span>
                  <span className={`grid size-5 place-items-center rounded-full ${selected ? "bg-[#2457d6] text-white" : "border border-[#cfd7e5] text-transparent"}`}>
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                </span>
                <span className="mt-3 block font-heading text-base font-bold text-[#13213c]">
                  {account.name}
                </span>
                <span className="mt-1 block text-[11px] font-semibold leading-4 text-[#63708a]">
                  {account.university}<br />{account.department}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <label htmlFor="demo-password" className="mt-5 block text-xs font-extrabold uppercase tracking-[0.13em] text-[#63708a]">
        Tanıtım parolası
      </label>
      <div className="relative mt-2">
        <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#7a859b]" aria-hidden="true" />
        <Input
          id="demo-password"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
          autoComplete="current-password"
          minLength={12}
          maxLength={128}
          required
          disabled={pending || !configured}
          placeholder="Sana verilen parolayı gir"
          className="h-13 rounded-2xl border-[#dfe5ef] pl-11 pr-12 text-sm"
        />
        <button
          type="button"
          onClick={() => setShowPassword((visible) => !visible)}
          disabled={pending || !configured}
          className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-[#63708a] transition-colors hover:bg-[#edf3ff] hover:text-[#2457d6] focus-visible:outline-2 focus-visible:outline-[#2457d6]"
          aria-label={showPassword ? "Parolayı gizle" : "Parolayı göster"}
        >
          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      <div aria-live="polite" className="min-h-11 pt-2">
        {!configured ? (
          <p className="rounded-xl border border-[#efc7c2] bg-[#fff1ef] px-3 py-2 text-xs font-semibold text-[#a23e32]">
            Tanıtım hesapları henüz sunucuda etkinleştirilmedi.
          </p>
        ) : error ? (
          <p className="rounded-xl border border-[#efc7c2] bg-[#fff1ef] px-3 py-2 text-xs font-semibold text-[#a23e32]">
            {error}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={pending || !configured || password.length < 12}
        className="h-13 w-full rounded-2xl bg-[#2457d6] text-sm font-extrabold text-white shadow-[0_12px_28px_rgba(36,87,214,.2)] hover:bg-[#1947b8]"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <LockKeyhole className="size-4" />}
        Öğrenci olarak giriş yap
        {!pending && <ArrowRight className="ml-1 size-4" />}
      </Button>
    </form>
  );
}
