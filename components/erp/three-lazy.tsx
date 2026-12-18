"use client";

import dynamic from "next/dynamic";

/** three.js n'est chargé qu'au besoin, côté navigateur : le reste de la page s'affiche sans attendre. */
export const LazyHero3D = dynamic(() => import("@/components/erp/scene-3d").then((m) => m.Hero3D), { ssr: false });
export const LazyClasses3D = dynamic(() => import("@/components/erp/scene-3d").then((m) => m.Classes3D), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-md bg-muted/50" />,
});
