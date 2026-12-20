"use client";

import dynamic from "next/dynamic";
import { LogoMark } from "@/components/erp/logo";

/** three.js n'est chargé qu'au besoin, côté navigateur : le reste de la page s'affiche sans attendre. */
export const LazyHero3D = dynamic(() => import("@/components/erp/scene-3d").then((m) => m.Hero3D), {
  ssr: false,
  // Pendant le chargement de three.js, l'emblème flotte déjà à sa place.
  loading: () => (
    <div className="grid h-full w-full place-items-center">
      <LogoMark tone="clair" className="h-32 w-auto animate-float opacity-80" />
    </div>
  ),
});
export const LazyClasses3D = dynamic(() => import("@/components/erp/scene-3d").then((m) => m.Classes3D), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-md bg-muted/50" />,
});
