/* eslint-disable @next/next/no-img-element -- photos du stockage public : tailles inconnues, déjà compressées au dépôt */
import { Photo } from "@/components/ui/photo";
import { photoSlot } from "@/lib/ipj";
import type { SitePhoto } from "@/lib/site-content";
import { cn } from "@/lib/utils";

/**
 * Image d'un emplacement du site : la photo déposée depuis la plateforme
 * (ERP → Site public → Photos du site), sinon le visuel d'origine.
 * Remplit son conteneur, qui doit être positionné et dimensionné.
 */
export function SiteVisual({
  slot, photos, alt, sizes, priority, className, decorative = false,
}: {
  slot: string;
  photos: Record<string, SitePhoto[]>;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Image d'ambiance : texte alternatif vide. */
  decorative?: boolean;
}) {
  const own = photos[slot]?.[0];
  if (own) {
    return (
      <img
        src={own.url}
        alt={decorative ? "" : own.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        className={cn("absolute inset-0 h-full w-full object-cover", className)}
      />
    );
  }
  const fallback = photoSlot(slot)?.fallback;
  return <Photo name={fallback} alt={decorative ? "" : alt} sizes={sizes} priority={priority} className={className} />;
}

/** Légende d'une photo déposée, s'il y en a une. */
export function visualCaption(slot: string, photos: Record<string, SitePhoto[]>) {
  return photos[slot]?.[0]?.caption || null;
}
