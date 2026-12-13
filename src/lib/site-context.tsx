"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Catalog } from "./catalog";

type SiteContent = Catalog & { publicOnly?: boolean };

const Content = createContext<Partial<SiteContent>>({});

export function SiteProvider({
  value,
  children,
}: {
  value: Partial<SiteContent>;
  children: ReactNode;
}) {
  const parent = useContext(Content);
  const merged = useMemo(() => ({ ...parent, ...value }), [parent, value]);
  return <Content.Provider value={merged}>{children}</Content.Provider>;
}

export function useSite() {
  return useContext(Content) as SiteContent;
}
