"use client";

/* eslint-disable @next/next/no-img-element -- photos du stockage public et du site, tailles variables */
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type GalleryItem = { id: string; url: string; alt: string; caption: string };

/** Mosaïque de photos avec visionneuse plein écran (clavier : ← → Échap). */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((o) => (o == null ? o : (o + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
  }, [open, close, step]);

  const current = open == null ? null : items[open];

  return (
    <>
      <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
        {items.map((item, i) => (
          <li key={item.id} className="break-inside-avoid">
            <button type="button" onClick={() => setOpen(i)} className="group relative block w-full overflow-hidden rounded-2xl bg-muted shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              <img src={item.url} alt={item.alt} loading="lazy" className="w-full transition-transform duration-700 ease-out group-hover:scale-105" />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <span aria-hidden className="absolute right-3 top-3 grid h-9 w-9 scale-75 place-items-center rounded-full bg-white/90 text-ink opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100"><ZoomIn className="h-4 w-4" /></span>
              {item.caption && <span className="absolute inset-x-0 bottom-0 translate-y-2 p-4 text-left text-sm font-semibold text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">{item.caption}</span>}
              <span className="sr-only">Agrandir : {item.alt}</span>
            </button>
          </li>
        ))}
      </ul>

      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.alt} className="fixed inset-0 z-[90] flex animate-fade-in flex-col bg-black/95 text-white" onClick={close}>
          <div className="flex items-center justify-between p-4 text-sm">
            <span className="tabular-nums text-white/70">{(open ?? 0) + 1} / {items.length}</span>
            <button type="button" onClick={close} aria-label="Fermer" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"><X className="h-6 w-6" /></button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16" onClick={(e) => e.stopPropagation()}>
            <img key={current.id} src={current.url} alt={current.alt} className="max-h-full max-w-full animate-scale-in rounded-lg object-contain" />
            {items.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label="Photo précédente" className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4"><ChevronLeft className="h-6 w-6" /></button>
                <button type="button" onClick={() => step(1)} aria-label="Photo suivante" className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4"><ChevronRight className="h-6 w-6" /></button>
              </>
            )}
          </div>
          <p className={cn("p-5 text-center text-sm", current.caption ? "text-white/90" : "text-white/60")} onClick={(e) => e.stopPropagation()}>{current.caption || current.alt}</p>
        </div>
      )}
    </>
  );
}
