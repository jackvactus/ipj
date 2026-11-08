"use client";

import dynamic from "next/dynamic";
import { TRACES } from "@/lib/content/traces";

const loading = () => <div className="not-prose surface my-8 h-64 animate-pulse bg-muted/60" aria-hidden />;

const SqlSandbox = dynamic(() => import("./sql-sandbox").then((m) => m.SqlSandbox), { ssr: false, loading });
const SqlPipeline = dynamic(() => import("./sql-pipeline").then((m) => m.SqlPipeline), { ssr: false, loading });
const Hanoi = dynamic(() => import("./hanoi").then((m) => m.Hanoi), { ssr: false, loading });
const AlgoTrace = dynamic(() => import("./algo-trace").then((m) => m.AlgoTrace), { ssr: false, loading });

/** Entraînement interactif inséré dans une leçon par ![Titre](widget:cle). */
export function Widget({ name }: { name: string }) {
  switch (name) {
    case "sql":
      return <SqlSandbox database="festival" />;
    case "sql-playlists":
      return <SqlSandbox database="playlists" />;
    case "sql-ordre-execution":
      return <SqlPipeline />;
    case "hanoi":
      return <Hanoi />;
    default:
      return TRACES[name] ? <AlgoTrace name={name} /> : null;
  }
}
