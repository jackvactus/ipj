"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Mots qui se succèdent sur place, par glissement vertical. Tous les mots occupent la même
 * case de grille : la largeur est celle du plus long, la ligne ne bouge pas.
 * Les lecteurs d'écran lisent la liste entière ; sans mouvement, le premier mot reste affiché.
 */
export function RotatingWords({ words, interval = 2600, className, wordClassName }: { words: string[]; interval?: number; className?: string; wordClassName?: string }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "false";
    if (still || words.length < 2) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => window.clearInterval(timer);
  }, [words.length, interval]);

  const previous = (index - 1 + words.length) % words.length;
  return (
    <span className={cn("relative inline-grid overflow-hidden align-bottom", className)}>
      <span className="sr-only">{words.join(", ")}</span>
      {words.map((word, i) => (
        <span
          key={word}
          aria-hidden
          className={cn(
            "col-start-1 row-start-1 whitespace-nowrap pb-[0.15em] transition-[transform,opacity] duration-500 ease-out",
            wordClassName,
            i === index ? "translate-y-0 opacity-100" : i === previous ? "-translate-y-full opacity-0" : "translate-y-full opacity-0",
          )}
        >
          {word}
        </span>
      ))}
    </span>
  );
}
