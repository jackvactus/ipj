"use client";

import { BookOpen, CornerDownLeft, FileText, Layers, Search, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type SearchEntry = { label: string; hint: string; href: string; kind: "page" | "module" | "lesson" };

const KINDS: Record<SearchEntry["kind"], { title: string; icon: LucideIcon }> = {
  page: { title: "Pages", icon: FileText },
  module: { title: "Modules", icon: Layers },
  lesson: { title: "Leçons", icon: BookOpen },
};

const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const MAX_RESULTS = 40;

/** Recherche rapide : ouvrir une page, un module ou une leçon sans quitter le clavier. */
export function CommandPalette({
  open, onOpenChange, entries,
}: { open: boolean; onOpenChange: (open: boolean) => void; entries: SearchEntry[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return entries.filter((e) => e.kind === "page");
    return entries
      .filter((e) => {
        const text = normalize(`${e.label} ${e.hint}`);
        return words.every((word) => text.includes(word));
      })
      .slice(0, MAX_RESULTS);
  }, [entries, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);
  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    onOpenChange(false);
    router.push(entry.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-2xl border-0 bg-popover p-0 shadow-lift data-[state=closed]:slide-out-to-top-[10%] data-[state=open]:slide-in-from-top-[10%] [&>button]:hidden">
        <DialogTitle className="sr-only">Rechercher</DialogTitle>
        <DialogDescription className="sr-only">Saisissez le nom d&apos;une page, d&apos;un module ou d&apos;une leçon.</DialogDescription>
        <div className="flex items-center gap-3 border-b px-4">
          <Search aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded
            aria-controls="palette-results"
            aria-activedescendant={results[active] ? `palette-${active}` : undefined}
            aria-label="Rechercher une page, un module ou une leçon"
            placeholder="Une leçon, un module, une page…"
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <ul ref={list} id="palette-results" role="listbox" aria-label="Résultats" className="no-scrollbar max-h-[min(26rem,60dvh)] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-10 text-center text-muted-foreground">Aucun résultat pour « {query} ».</li>}
          {results.map((entry, index) => {
            const { title, icon: Icon } = KINDS[entry.kind];
            const firstOfKind = index === 0 || results[index - 1].kind !== entry.kind;
            return (
              <li key={entry.href} role="presentation">
                {firstOfKind && <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</p>}
                <button
                  type="button"
                  id={`palette-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={index === active}
                  onMouseMove={() => setActive(index)}
                  onClick={() => go(entry)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
                    index === active && "bg-accent text-accent-foreground",
                  )}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-primary"><Icon aria-hidden className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold leading-snug">{entry.label}</span>
                    <span className="block truncate text-sm text-muted-foreground">{entry.hint}</span>
                  </span>
                  {index === active && <CornerDownLeft aria-hidden className="h-4 w-4 shrink-0 opacity-60" />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="hidden items-center gap-4 border-t px-4 py-2 text-xs text-muted-foreground sm:flex">
          <span><kbd className="key-chip">↑</kbd> <kbd className="key-chip">↓</kbd> pour naviguer</span>
          <span><kbd className="key-chip">Entrée</kbd> pour ouvrir</span>
          <span><kbd className="key-chip">Échap</kbd> pour fermer</span>
        </p>
      </DialogContent>
    </Dialog>
  );
}
