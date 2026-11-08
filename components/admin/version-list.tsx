"use client";

import { ChevronDown, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { Markdown } from "@/components/course/markdown";
import { Button } from "@/components/ui/button";
import { restoreLessonVersion } from "@/lib/actions/content-tools";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type LessonVersion = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  profiles: { full_name: string; email: string } | null;
};

/** Versions antérieures : la restauration conserve la version en cours dans l'historique. */
export function VersionList({ versions, currentLength }: { versions: LessonVersion[]; currentLength: number }) {
  const [open, setOpen] = useState<string | null>(null);
  const { pending, run } = useAction();
  return (
    <ul className="space-y-3">
      {versions.map((version) => {
        const difference = version.body.length - currentLength;
        return (
          <li key={version.id} className="surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold">{version.title}</p>
                <p className="text-sm text-muted-foreground">
                  {formatDateTime(version.created_at)} · {version.profiles?.full_name || version.profiles?.email || "Injection du contenu"} ·{" "}
                  {difference === 0 ? "même longueur" : `${Math.abs(difference)} caractères de ${difference > 0 ? "plus" : "moins"}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" aria-expanded={open === version.id} onClick={() => setOpen(open === version.id ? null : version.id)}>
                  <ChevronDown aria-hidden className={cn("mr-1 h-4 w-4 transition-transform", open === version.id && "rotate-180")} /> Aperçu
                </Button>
                <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => restoreLessonVersion(version.id))}>
                  <RotateCcw aria-hidden className="mr-1.5 h-4 w-4" /> Rétablir
                </Button>
              </div>
            </div>
            {open === version.id && <div className="mt-4 rounded-xl border bg-background p-4"><Markdown source={version.body || "*Texte vide.*"} /></div>}
          </li>
        );
      })}
    </ul>
  );
}
