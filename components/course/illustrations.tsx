import type { ReactElement } from "react";
import { algoDrawings } from "./illus/algo";
import { bdDrawings } from "./illus/bd";
import { machineDrawings } from "./illus/machine";

/** Tous les schémas vectoriels animés, par clé (voir lib/content/illustration-keys.ts). */
const drawings: Record<string, () => ReactElement> = { ...machineDrawings, ...algoDrawings, ...bdDrawings };

export const DRAWING_KEYS = Object.keys(drawings);

export function Illustration({ name, caption }: { name: string; caption?: string }) {
  const Drawing = drawings[name];
  if (!Drawing) return null;
  return (
    <figure className="not-prose my-7 rounded-xl border bg-card/60 p-3 sm:p-5">
      <div role="img" aria-label={caption || "Illustration"} className="mx-auto max-w-2xl">
        <Drawing />
      </div>
      {caption && <figcaption className="mt-3 text-center text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
