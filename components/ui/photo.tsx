import Image from "next/image";
import { PHOTOS, resolvePhotoKey } from "@/lib/content/photos";
import { cn } from "@/lib/utils";

/**
 * Photographie du registre (lib/content/photos.ts), optimisée par Next.js.
 * Elle remplit son conteneur, qui doit être positionné et dimensionné.
 */
export function Photo({
  name, alt, sizes = "(min-width: 1024px) 50vw, 100vw", priority, className, position,
}: {
  name: string | null | undefined;
  /** Remplace le texte alternatif du registre, ou le vide si l'image est décorative. */
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  position?: string;
}) {
  const key = resolvePhotoKey(name);
  const photo = key && PHOTOS[key];
  if (!photo) return null;
  return (
    <Image
      src={photo.file}
      alt={alt ?? photo.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className)}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}
