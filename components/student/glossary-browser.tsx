"use client";

import { ArrowUpRight, Search, SpellCheck } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/app/page-header";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type GlossaryEntry = { term: string; definition: string; lesson: { slug: string; title: string }; module?: string };

const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const letterOf = (term: string) => normalize(term).charAt(0).toUpperCase();

/** Tous les mots définis dans les leçons, à chercher ou à parcourir par lettre. */
export function GlossaryBrowser({ entries }: { entries: GlossaryEntry[] }) {
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState<string | null>(null);

  const letters = useMemo(() => [...new Set(entries.map((e) => letterOf(e.term)))].filter((l) => /[A-Z]/.test(l)).sort(), [entries]);

  const shown = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return entries.filter((entry) => {
      if (letter && letterOf(entry.term) !== letter) return false;
      const text = normalize(`${entry.term} ${entry.definition}`);
      return words.every((word) => text.includes(word));
    });
  }, [entries, letter, query]);

  if (entries.length === 0) {
    return <EmptyState icon={SpellCheck} title="Le glossaire est en préparation">Les définitions apparaîtront ici dès qu&apos;elles seront publiées.</EmptyState>;
  }

  return (
    <>
      <div className="surface sticky top-[4.5rem] z-20 p-3 sm:p-4">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Chercher un mot, par exemple « jointure »"
            aria-label="Chercher dans le glossaire"
            className="pl-9"
          />
        </div>
        <div role="group" aria-label="Filtrer par lettre" className="mt-3 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setLetter(null)}
            aria-pressed={letter === null}
            className={cn("rounded-lg px-2.5 py-1 text-sm font-bold transition-colors", letter === null ? "bg-primary text-primary-foreground" : "hover:bg-accent")}
          >
            Tout
          </button>
          {letters.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLetter(letter === l ? null : l)}
              aria-pressed={letter === l}
              className={cn("h-8 w-8 rounded-lg text-sm font-bold transition-colors", letter === l ? "bg-primary text-primary-foreground" : "hover:bg-accent")}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="mb-3 mt-4 text-sm text-muted-foreground">
        {shown.length} mot{shown.length > 1 ? "s" : ""} sur {entries.length}
      </p>
      {shown.length === 0 ? (
        <EmptyState icon={Search} title="Aucun mot trouvé">Essayez un autre mot ou retirez le filtre.</EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((entry) => (
            <li key={entry.term} className="lift-card flex flex-col p-4">
              <p className="font-display text-lg font-bold">{entry.term}</p>
              <p className="mt-1 flex-1 text-muted-foreground">{entry.definition}</p>
              <Link href={`/apprendre/${entry.lesson.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary underline-offset-4 hover:underline">
                <span className="truncate">{entry.lesson.title}</span> <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
