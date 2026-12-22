"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ReviewRefresh({ version }: { version: string }) {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (/^\/(admin|legacy-admin|patient|portal|staff|login)(\/|$)/.test(path))
      return;
    const controller = new AbortController();
    let pending = false;
    async function check() {
      if (
        document.hidden ||
        pending ||
        document.activeElement?.closest("form") ||
        document.querySelector(
          'dialog[open], [role="dialog"], iframe[src*="youtube"]',
        )
      )
        return;
      pending = true;
      try {
        const response = await fetch("/api/review-version", {
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal,
        });
        if (
          response.ok &&
          (await response.text()) !== version &&
          !controller.signal.aborted
        )
          router.refresh();
      } catch {
        // The development server may be restarting.
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", check);
    };
  }, [version, path, router]);
  return null;
}
