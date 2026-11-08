"use client";

import { Award, Bell, BookOpen, Flame, Mail, Megaphone, Sparkles, Target, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { StudentNotice } from "@/lib/student";
import { cn } from "@/lib/utils";

const TONES: Record<StudentNotice["tone"], { icon: LucideIcon; className: string }> = {
  flame: { icon: Flame, className: "bg-highlight/15 text-highlight" },
  book: { icon: BookOpen, className: "bg-accent text-accent-foreground" },
  target: { icon: Target, className: "bg-primary/15 text-primary" },
  award: { icon: Award, className: "bg-warning/15 text-warning" },
  star: { icon: Sparkles, className: "bg-warning/15 text-warning" },
  mail: { icon: Mail, className: "bg-primary/15 text-primary" },
  megaphone: { icon: Megaphone, className: "bg-accent text-accent-foreground" },
};

const STORAGE_KEY = "ic3-notices-read";

function readSeen(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

/** Rappels déduits de l'avancement : rien n'est envoyé, tout se recalcule à chaque visite. */
export function Notifications({ notices }: { notices: StudentNotice[] }) {
  const [seen, setSeen] = useState<string[] | null>(null);

  useEffect(() => setSeen(readSeen()), []);

  const unread = seen === null ? 0 : notices.filter((n) => !seen.includes(n.id)).length;

  const onOpenChange = (open: boolean) => {
    if (!open) return;
    const ids = notices.map((n) => n.id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Stockage indisponible : la pastille reviendra à la prochaine visite.
    }
    setSeen(ids);
  };

  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `Rappels, ${unread} non lus` : "Rappels"}>
          <Bell aria-hidden className={cn("h-[18px] w-[18px]", unread > 0 && "animate-wiggle")} />
          {unread > 0 && (
            <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-highlight px-1 text-[0.65rem] font-bold text-highlight-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-2 shadow-lift">
        <p className="px-2 py-1.5 font-display font-bold">Vos rappels</p>
        {notices.length === 0 ? (
          <p className="px-2 pb-3 text-sm text-muted-foreground">Tout est à jour. Bravo !</p>
        ) : (
          <ul>
            {notices.map((notice) => {
              const { icon: Icon, className } = TONES[notice.tone];
              return (
                <li key={notice.id}>
                  <Link href={notice.href} className="flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-accent">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg", className)}><Icon aria-hidden className="h-4 w-4" /></span>
                    <span className="min-w-0">
                      <span className="block font-bold leading-snug">{notice.title}</span>
                      <span className="block text-sm text-muted-foreground">{notice.text}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
