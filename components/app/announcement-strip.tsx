"use client";

import { Info, Megaphone, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CLOSED_ANNOUNCEMENTS_COOKIE } from "@/lib/site";

export type ShellAnnouncement = { id: string; title: string; body: string; pinned: boolean };

const MAX_CLOSED = 20;

/**
 * Bandeau d'information du site et dernière annonce, que chacun peut fermer.
 * Le serveur connaît les annonces fermées : la page ne bouge pas au chargement.
 */
export function AnnouncementStrip({
  announcements, closed, more, siteNotice,
}: { announcements: ShellAnnouncement[]; closed: string[]; more: boolean; siteNotice: string }) {
  const [hidden, setHidden] = useState(closed);

  const close = (id: string) => {
    const next = [id, ...hidden].slice(0, MAX_CLOSED);
    setHidden(next);
    document.cookie = `${CLOSED_ANNOUNCEMENTS_COOKIE}=${next.join(".")}; path=/; max-age=31536000; samesite=lax`;
  };

  const latest = announcements.find((a) => !hidden.includes(a.id));

  return (
    <div className="no-print">
      {siteNotice && (
        <p className="mb-4 flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm font-bold">
          <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-warning" /> {siteNotice}
        </p>
      )}
      {latest && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/25 bg-accent/70 px-4 py-3 backdrop-blur">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Megaphone aria-hidden className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{latest.title}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{latest.body}</p>
            {more && <Link href="/annonces" className="text-sm font-bold text-primary underline-offset-4 hover:underline">Voir toutes les annonces</Link>}
          </div>
          <button type="button" onClick={() => close(latest.id)} aria-label="Fermer l'annonce" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground">
            <X aria-hidden className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
