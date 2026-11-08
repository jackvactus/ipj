"use client";

import { ArrowUpRight, Bookmark as BookmarkIcon, Check, Layers, RotateCcw, Shuffle, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/format";
import {
  bookmarksKey, cardsKey, deckOrder, masteredCount, readJson, remember, writeJson, type Bookmark, type CardMemories,
} from "@/lib/revision";
import { cn } from "@/lib/utils";

export type RevisionCard = { term: string; definition: string; lesson: { slug: string; title: string }; module: string };

const SESSION = 12;

/** Cartes de révision tirées du glossaire. Les réponses restent dans ce navigateur. */
export function Flashcards({ userId, cards }: { userId: string; cards: RevisionCard[] }) {
  const storage = cardsKey(userId);
  const [memories, setMemories] = useState<CardMemories | null>(null);
  const [module, setModule] = useState("");
  const [deck, setDeck] = useState<RevisionCard[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [score, setScore] = useState({ known: 0, missed: 0 });

  const modules = useMemo(() => [...new Set(cards.map((c) => c.module))].filter(Boolean), [cards]);
  const pool = useMemo(() => (module ? cards.filter((c) => c.module === module) : cards), [cards, module]);

  const deal = useCallback((known: CardMemories) => {
    setDeck(deckOrder(pool, known).slice(0, SESSION));
    setIndex(0);
    setFlipped(false);
    setScore({ known: 0, missed: 0 });
  }, [pool]);

  useEffect(() => {
    const stored = readJson<CardMemories>(storage, {});
    setMemories(stored);
    deal(stored);
  }, [deal, storage]);

  const card = deck[index];
  const finished = deck.length > 0 && index >= deck.length;

  const answer = useCallback((known: boolean) => {
    if (!card || !memories) return;
    const next = { ...memories, [card.term]: remember(memories[card.term], known, new Date().toISOString()) };
    setMemories(next);
    writeJson(storage, next);
    setScore((s) => (known ? { ...s, known: s.known + 1 } : { ...s, missed: s.missed + 1 }));
    setFlipped(false);
    setIndex((i) => i + 1);
  }, [card, memories, storage]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (event.key === " ") {
        event.preventDefault();
        setFlipped((value) => !value);
      } else if (flipped && event.key === "1") answer(false);
      else if (flipped && event.key === "2") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, flipped]);

  if (cards.length === 0) {
    return <EmptyState icon={Layers} title="Aucune carte pour le moment">Les cartes apparaîtront dès que des définitions seront publiées.</EmptyState>;
  }

  const mastered = memories ? masteredCount(memories, pool.map((c) => c.term)) : 0;
  const percent = deck.length ? Math.round((100 * Math.min(index, deck.length)) / deck.length) : 0;

  return (
    <section aria-label="Cartes de révision">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select value={module} onChange={(event) => setModule(event.target.value)} aria-label="Choisir un module" className="h-10 min-w-0 max-w-full rounded-lg border bg-card px-3">
          <option value="">Tous les modules</option>
          {modules.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <p className="text-sm text-muted-foreground">{mastered} sur {pool.length} cartes maîtrisées</p>
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => memories && deal(memories)}><Shuffle aria-hidden className="mr-1.5 h-4 w-4" /> Nouveau tirage</Button>
      </div>

      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full bg-gradient-to-r from-primary to-highlight transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>

      {finished ? (
        <div className="surface p-8 text-center animate-scale-in">
          <p className="font-display text-3xl font-extrabold">Série terminée !</p>
          <p className="mt-2 text-lg text-muted-foreground">{score.known} carte{score.known > 1 ? "s" : ""} sue{score.known > 1 ? "s" : ""}, {score.missed} à revoir.</p>
          <Button className="mt-5" onClick={() => memories && deal(memories)}><RotateCcw aria-hidden className="mr-2 h-4 w-4" /> Nouvelle série</Button>
        </div>
      ) : card ? (
        <>
          <p className="mb-2 text-center text-sm font-bold text-muted-foreground">Carte {index + 1} sur {deck.length}</p>
          <div className="flip-scene mx-auto max-w-xl">
            <button
              type="button"
              onClick={() => setFlipped(!flipped)}
              aria-pressed={flipped}
              aria-label={flipped ? "Revoir le mot" : "Retourner la carte"}
              className={cn("flip-card h-64 w-full sm:h-72", flipped && "is-flipped")}
            >
              <span className="flip-face surface flex-col border-primary/20 p-6">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{card.module}</span>
                <span className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">{card.term}</span>
                <span className="mt-4 text-sm text-muted-foreground">Touchez la carte, ou appuyez sur Espace</span>
              </span>
              <span className="flip-face flip-back surface flex-col bg-accent/60 p-6">
                <span className="text-lg">{card.definition}</span>
              </span>
            </button>
          </div>
          <div className={cn("mx-auto mt-5 grid max-w-xl grid-cols-2 gap-3 transition-opacity", !flipped && "pointer-events-none opacity-40")}>
            <Button variant="outline" size="lg" disabled={!flipped} onClick={() => answer(false)}><X aria-hidden className="mr-2 h-5 w-5 text-destructive" /> À revoir</Button>
            <Button size="lg" disabled={!flipped} onClick={() => answer(true)}><Check aria-hidden className="mr-2 h-5 w-5" /> Je savais</Button>
          </div>
          <p className="mt-3 text-center text-sm">
            <Link prefetch={false} href={`/apprendre/${card.lesson.slug}`} className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline">Revoir la leçon « {card.lesson.title} » <ArrowUpRight aria-hidden className="h-3.5 w-3.5" /></Link>
          </p>
        </>
      ) : null}
    </section>
  );
}

/** Leçons mises de côté depuis le lecteur. */
export function Bookmarks({ userId }: { userId: string }) {
  const storage = bookmarksKey(userId);
  const [list, setList] = useState<Bookmark[] | null>(null);
  useEffect(() => setList(readJson<Bookmark[]>(storage, [])), [storage]);

  const remove = (slug: string) => {
    const next = (list ?? []).filter((b) => b.slug !== slug);
    setList(next);
    writeJson(storage, next);
  };

  if (list === null) return null;
  if (list.length === 0) {
    return (
      <EmptyState icon={BookmarkIcon} title="Aucune leçon mise de côté">
        Dans une leçon, cliquez sur « À revoir » pour la retrouver ici.
      </EmptyState>
    );
  }
  return (
    <ul className="surface divide-y">
      {list.map((bookmark) => (
        <li key={bookmark.slug} className="flex items-center gap-3 p-4">
          <BookmarkIcon aria-hidden className="h-5 w-5 shrink-0 fill-highlight text-highlight" />
          <Link prefetch={false} href={`/apprendre/${bookmark.slug}`} className="min-w-0 flex-1 hover:underline">
            <span className="block truncate font-bold">{bookmark.title}</span>
            <span className="block truncate text-sm text-muted-foreground">{bookmark.module ? `${bookmark.module} · ` : ""}{formatRelative(bookmark.savedAt)}</span>
          </Link>
          <Button variant="ghost" size="icon" aria-label={`Retirer ${bookmark.title}`} onClick={() => remove(bookmark.slug)}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
        </li>
      ))}
    </ul>
  );
}
