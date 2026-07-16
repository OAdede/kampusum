"use client";

import { AppError } from "@/components/errors/app-error";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="tr">
      <body>
        <AppError error={error} reset={reset} title="Kampüsüm şu anda yanıt veremiyor" />
      </body>
    </html>
  );
}
