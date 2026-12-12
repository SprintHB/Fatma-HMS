"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Catalog } from "./catalog";

const Content = createContext<Partial<Catalog>>({});

export function SiteProvider({
  value,
  children,
}: {
  value: Partial<Catalog>;
  children: ReactNode;
}) {
  const parent = useContext(Content);
  const merged = useMemo(() => ({ ...parent, ...value }), [parent, value]);
  return <Content.Provider value={merged}>{children}</Content.Provider>;
}

export function useSite() {
  return useContext(Content) as Catalog;
}
