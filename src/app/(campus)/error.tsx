"use client";

import { AppError } from "@/components/errors/app-error";

export default function CampusError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <AppError error={error} reset={reset} title="Bu kampüs alanı yüklenemedi" />;
}
