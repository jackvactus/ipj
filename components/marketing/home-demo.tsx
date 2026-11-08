"use client";

import { Database, Footprints, Trophy } from "lucide-react";
import { useState } from "react";
import { Widget } from "@/components/course/practice/widget";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "trace-pgcd", label: "Trace d'un algorithme", icon: Footprints },
  { key: "sql", label: "Requête SQL", icon: Database },
  { key: "hanoi", label: "Tours de Hanoï", icon: Trophy },
] as const;

/** Les trois entraînements interactifs du cours, à essayer sans compte depuis l'accueil. */
export function HomeDemo() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("trace-pgcd");
  return (
    <div>
      <div role="tablist" aria-label="Choisir un entraînement" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors",
              tab === t.key ? "border-primary bg-primary text-primary-foreground shadow-glow" : "bg-card hover:bg-accent",
            )}
          >
            <t.icon aria-hidden className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="[&>section]:mt-4">
        <Widget key={tab} name={tab} />
      </div>
    </div>
  );
}
