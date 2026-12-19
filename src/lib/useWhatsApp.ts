"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSite } from "./site-context";
import { chatUrl, type ChatTopic } from "./whatsapp";

const change = "fatma:chat-topic";

// Transient CTA context only. Nothing is stored in cookies, history or local storage.
export function selectChatTopic(topic: ChatTopic) {
  window.dispatchEvent(new CustomEvent(change, { detail: topic }));
}

export function useWhatsApp() {
  const site = useSite();
  const path = usePathname();
  const [selection, setSelection] = useState<{ path: string; topic: ChatTopic }>();
  const defaultTopic = path === "/ivf" ? "ivf" : path === "/ayushman-bharat" ? "ayushman" : "general";

  useEffect(() => {
    function select(topic: ChatTopic) {
      setSelection({ path, topic });
    }
    function fromSection() {
      const id = window.location.hash.slice(1);
      if (path === "/specialities") {
        select({ specialityId: id || site.SPECIALITIES[0]?.id });
      } else if (path === "/" && id.startsWith("centre-")) {
        select({ specialityId: id.slice(7) });
      } else if ((path === "/" || path === "/doctors") && site.DOCTORS.some(d =>
        d.id === id && (path === "/" ? d.showOnHomepage : d.showInDirectory))) {
        select({ doctorId: id });
      } else if ((id === "ivf" || id === "ayushman") && document.getElementById(id)) {
        select(id);
      } else {
        setSelection(undefined);
      }
    }
    function fromCTA(event: Event) {
      select((event as CustomEvent<ChatTopic>).detail);
    }
    fromSection();
    window.addEventListener("hashchange", fromSection);
    window.addEventListener(change, fromCTA);
    return () => {
      window.removeEventListener("hashchange", fromSection);
      window.removeEventListener(change, fromCTA);
    };
  }, [path, site.DOCTORS, site.SPECIALITIES]);

  return chatUrl(site.HOSPITAL_CONFIG.whatsapp, selection?.path === path ? selection.topic : defaultTopic, site);
}
