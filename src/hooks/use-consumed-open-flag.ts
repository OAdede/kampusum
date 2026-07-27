"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Deep links such as `/kaynaklar?yeni=1` open a creation dialog on first paint.
 * The flag used to stay in the URL, so closing the dialog and then refreshing —
 * or navigating back to the page — re-opened it with no way to dismiss it for
 * good. Strip the parameter once it has been consumed; the dialog state is
 * already in React by then, so this does not close it.
 */
export function useConsumedOpenFlag(parameter: string, consumed: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!consumed || !searchParams.has(parameter)) return;
    const next = new URLSearchParams(searchParams);
    next.delete(parameter);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [consumed, parameter, pathname, router, searchParams]);
}
