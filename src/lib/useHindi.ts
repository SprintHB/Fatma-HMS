"use client";

import { useEffect, useState } from "react";

export function useHindi() {
  const [hi, set] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        set(localStorage.getItem("fh-language") === "hi");
      } catch {}
    };
    read();
    window.addEventListener("fh-language", read);
    return () => window.removeEventListener("fh-language", read);
  }, []);
  return [
    hi,
    (value: boolean) => {
      set(value);
      try {
        localStorage.setItem("fh-language", value ? "hi" : "en");
        window.dispatchEvent(new Event("fh-language"));
      } catch {}
    },
  ] as const;
}
