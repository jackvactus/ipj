"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Entry = { id: string; label: string };

const slugOf = (text: string, index: number) =>
  `${text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50)}-${index}`;

/** Sommaire de la page, sur les grands écrans. Il suit la lecture. */
export function LessonToc({ lessonId }: { lessonId: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = [...document.querySelectorAll<HTMLElement>("#contenu h2")].filter((h) => !h.closest(".not-prose") && h.innerText.trim());
    headings.forEach((heading, index) => {
      if (!heading.id) heading.id = slugOf(heading.innerText, index);
      heading.style.scrollMarginTop = "8rem";
    });
    setEntries(headings.map((h) => ({ id: h.id, label: h.innerText.trim() })));

    const observer = new IntersectionObserver(
      (records) => {
        const visible = records.filter((r) => r.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-15% 0px -70% 0px" },
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [lessonId]);

  if (entries.length < 3) return null;

  return (
    <nav aria-label="Sur cette page" className="no-print no-scrollbar sticky top-24 hidden max-h-[calc(100dvh-8rem)] w-48 shrink-0 self-start overflow-y-auto pt-8 xl:block">
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Sur cette page</p>
      <ul className="space-y-0.5 border-l">
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={active === entry.id ? "location" : undefined}
              className={cn(
                "-ml-px block border-l-2 py-1 pl-3 text-sm leading-snug transition-colors",
                active === entry.id ? "border-primary font-bold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {entry.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
