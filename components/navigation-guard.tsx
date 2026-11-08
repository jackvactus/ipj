"use client";

import { useEffect } from "react";

const DELAY_MS = 4000;

/**
 * Filet de sécurité. Dans les premières secondes d'une page, le routeur de Next.js
 * laisse parfois retomber une navigation sans erreur : le serveur a répondu, mais la
 * page ne change pas. Si l'adresse n'a pas bougé après ce délai, on ouvre le lien
 * normalement, pour qu'un clic ne reste jamais sans effet.
 */
export function NavigationGuard() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const onClick = (event: MouseEvent) => {
      // Seuls les liens pris en charge par le routeur annulent l'action du navigateur.
      if (!event.defaultPrevented) return;
      const anchor = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target) return;
      const url = new URL(anchor.href);
      const from = location.pathname + location.search;
      if (url.origin !== location.origin || url.pathname + url.search === from) return;

      clearTimeout(timer);
      timer = setTimeout(() => {
        if (location.pathname + location.search === from) location.assign(url.href);
      }, DELAY_MS);
    };

    window.addEventListener("click", onClick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
