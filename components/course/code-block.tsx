"use client";

import { Check, Copy, Play, SquareTerminal, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { parseCodeLanguage, TOKEN_CLASS, tokenize } from "@/lib/highlight";
import { cn } from "@/lib/utils";

// Le moteur SQL n'est chargé que si l'étudiant exécute une requête.
const SqlSandbox = dynamic(() => import("./practice/sql-sandbox").then((m) => m.SqlSandbox), { ssr: false });

/**
 * Bloc de code d'une leçon : coloration, copie, et pour le SQL un bouton qui exécute
 * la requête sur la base d'exemple du cours. Un bloc « console » montre ce qu'affiche
 * un programme à l'exécution, comme les captures d'écran du support.
 */
export function CodeBlock({ code, className }: { code: string; className?: string }) {
  const { language, runnable, database, label } = parseCodeLanguage(className);
  const text = code.replace(/\n$/, "");
  const tokens = useMemo(() => tokenize(text, language), [text, language]);
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (language === "console") {
    return (
      <figure className="not-prose my-6 overflow-hidden rounded-xl border border-ink-soft bg-ink shadow-soft">
        <figcaption className="flex items-center gap-2 border-b border-ink-foreground/10 bg-ink-soft px-4 py-2 text-xs font-bold text-ink-foreground/80">
          <span aria-hidden className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-highlight/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
          </span>
          <SquareTerminal aria-hidden className="ml-1 h-4 w-4" /> Résultat de l&apos;exécution
        </figcaption>
        <pre className="code-panel m-0 whitespace-pre text-[hsl(var(--code-str))]">{text}</pre>
      </figure>
    );
  }

  return (
    <div className="not-prose my-6">
      <figure className="overflow-hidden rounded-xl border border-ink-soft bg-ink shadow-soft">
        <figcaption className="flex items-center justify-between gap-2 border-b border-ink-foreground/10 bg-ink-soft py-1.5 pl-4 pr-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-ink-foreground/70">{label || "Code"}</span>
          <span className="flex items-center gap-1">
            {runnable && (
              <Button
                size="sm"
                variant={running ? "outline-light" : "warm"}
                className="h-7 rounded-md px-2.5 text-xs"
                onClick={() => setRunning((r) => !r)}
                aria-expanded={running}
              >
                {running ? <X aria-hidden className="mr-1 h-3.5 w-3.5" /> : <Play aria-hidden className="mr-1 h-3.5 w-3.5" />}
                {running ? "Fermer" : "Exécuter"}
              </Button>
            )}
            <button
              type="button"
              onClick={copy}
              className="grid h-7 w-7 place-items-center rounded-md text-ink-foreground/70 transition-colors hover:bg-ink-foreground/10 hover:text-ink-foreground"
              aria-label={copied ? "Code copié" : "Copier le code"}
              title={copied ? "Copié" : "Copier"}
            >
              {copied ? <Check aria-hidden className="h-4 w-4 text-success" /> : <Copy aria-hidden className="h-4 w-4" />}
            </button>
          </span>
        </figcaption>
        <pre className="code-panel m-0 whitespace-pre">
          <code>
            {tokens.map((t, i) =>
              t.kind === "plain" ? t.text : (
                <span key={i} className={cn(TOKEN_CLASS[t.kind])}>
                  {t.text}
                </span>
              ),
            )}
          </code>
        </pre>
      </figure>
      {running && <SqlSandbox database={database} initialQuery={text} autoRun compact />}
    </div>
  );
}
