"use client";

import { Database, KeyRound, Link2, Loader2, Play, RotateCcw, TableProperties, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SAMPLE_DATABASES, type SampleDatabaseKey } from "@/lib/content/databases";
import { explainSqlError, openSampleDatabase, type QueryResult, type SqlDatabase } from "@/lib/sqljs";
import { cn } from "@/lib/utils";
import { ResultTable } from "./result-table";

type Outcome =
  | { kind: "rows"; results: QueryResult[]; ms: number }
  | { kind: "changed"; count: number; ms: number }
  | { kind: "error"; message: string };

/**
 * Bac à sable SQL : une vraie base SQLite, exécutée dans le navigateur, remplie avec
 * les données du cours. L'étudiant peut tout essayer, y compris modifier la base :
 * « Réinitialiser la base » rétablit les données d'origine. Rien n'est envoyé au serveur.
 */
export function SqlSandbox({
  database = "festival",
  initialQuery,
  autoRun = false,
  compact = false,
}: {
  database?: SampleDatabaseKey;
  initialQuery?: string;
  autoRun?: boolean;
  compact?: boolean;
}) {
  const sample = SAMPLE_DATABASES[database];
  const start = initialQuery ?? sample.starter;
  const db = useRef<SqlDatabase | null>(null);
  const [query, setQuery] = useState(start);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [showSchema, setShowSchema] = useState(!compact);
  const [dirty, setDirty] = useState(false);

  const execute = useCallback((sql: string) => {
    if (!db.current) return;
    const text = sql.trim();
    if (!text) return;
    const t0 = performance.now();
    try {
      const results = db.current.exec(text);
      const ms = Math.round(performance.now() - t0);
      if (results.length > 0) setOutcome({ kind: "rows", results, ms });
      else {
        const count = db.current.getRowsModified();
        if (count > 0) setDirty(true);
        // Une requête SELECT sans résultat renvoie aussi un tableau vide.
        if (/^\s*(--.*\n\s*)*(select|with)\b/i.test(text)) setOutcome({ kind: "rows", results: [], ms });
        else setOutcome({ kind: "changed", count, ms });
      }
    } catch (error) {
      setOutcome({ kind: "error", message: explainSqlError(error instanceof Error ? error.message : String(error)) });
    }
  }, []);

  const open = useCallback(async () => {
    setStatus("loading");
    try {
      db.current?.close();
      db.current = await openSampleDatabase(database);
      setStatus("ready");
      setDirty(false);
      return true;
    } catch {
      setStatus("failed");
      return false;
    }
  }, [database]);

  useEffect(() => {
    let cancelled = false;
    open().then((ok) => {
      if (ok && !cancelled && autoRun) execute(start);
    });
    return () => {
      cancelled = true;
      db.current?.close();
      db.current = null;
    };
    // L'ouverture ne dépend que de la base choisie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database]);

  const run = () => execute(query);

  const resetBase = async () => {
    if (await open()) execute(query);
  };

  const browse = (table: string) => {
    const sql = `SELECT * FROM ${table};`;
    setQuery(sql);
    execute(sql);
  };

  const rows = query.split("\n").length;

  return (
    <section aria-label={`Bac à sable SQL, base ${sample.title}`} className="not-prose surface my-6 overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-accent/50 px-4 py-2.5">
        <p className="flex items-center gap-2 font-bold">
          <Database aria-hidden className="h-5 w-5 text-primary" /> Bac à sable SQL
          <span className="rounded-md bg-card px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">{sample.title}</span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => setShowSchema((s) => !s)} aria-expanded={showSchema}>
            <TableProperties aria-hidden className="mr-1.5 h-4 w-4" /> {showSchema ? "Masquer les tables" : "Voir les tables"}
          </Button>
          {dirty && (
            <Button size="sm" variant="ghost" onClick={resetBase}>
              <RotateCcw aria-hidden className="mr-1.5 h-4 w-4" /> Réinitialiser la base
            </Button>
          )}
        </div>
      </header>

      {showSchema && (
        <div className="grid gap-2 border-b bg-muted/40 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {sample.tables.map((table) => (
            <div key={table.name} className="rounded-lg border bg-card p-2.5 text-sm">
              <button
                type="button"
                onClick={() => browse(table.name)}
                disabled={status !== "ready"}
                className="font-mono font-bold text-primary underline-offset-2 hover:underline disabled:opacity-60"
                title={`Afficher le contenu de ${table.name}`}
              >
                {table.name}
              </button>
              <p className="mt-0.5 text-xs text-muted-foreground">{table.description}</p>
              <ul className="mt-1.5 space-y-0.5">
                {table.columns.map((c) => (
                  <li key={c.name} className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                    {c.key?.includes("PK") ? (
                      <KeyRound aria-label="clé primaire" className="h-3.5 w-3.5 text-highlight" />
                    ) : c.key === "FK" ? (
                      <Link2 aria-label="clé étrangère" className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <span className="inline-block h-3.5 w-3.5" />
                    )}
                    <span className={cn(c.key?.includes("PK") && "font-bold underline", c.key === "FK" && "italic")}>{c.name}</span>
                    <span className="text-muted-foreground">{c.type}</span>
                    {c.key?.includes("FK") && c.note && <span className="text-[0.7rem] text-muted-foreground">{c.note}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="p-3 sm:p-4">
        <label htmlFor={`sql-${sample.key}-${start.length}`} className="sr-only">Votre requête SQL</label>
        <textarea
          id={`sql-${sample.key}-${start.length}`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              run();
            }
          }}
          rows={Math.min(Math.max(rows, 3), 14)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="code-panel block w-full resize-y rounded-xl border-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Button onClick={run} disabled={status !== "ready"}>
            {status === "loading" ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Play aria-hidden className="mr-2 h-4 w-4" />}
            Exécuter
          </Button>
          <Button variant="outline" onClick={() => setQuery(start)} disabled={query === start}>
            <RotateCcw aria-hidden className="mr-2 h-4 w-4" /> Requête d&apos;origine
          </Button>
          <span className="text-xs text-muted-foreground">Raccourci : Ctrl + Entrée</span>
        </div>

        <div aria-live="polite" className="mt-3">
          {status === "failed" && (
            <p className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm font-bold text-destructive">
              <TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> Le moteur SQL n&apos;a pas pu démarrer. Vérifiez votre connexion, puis rechargez la page.
            </p>
          )}
          {outcome?.kind === "error" && (
            <p className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm font-bold text-destructive">
              <TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {outcome.message}
            </p>
          )}
          {outcome?.kind === "changed" && (
            <p className="rounded-xl bg-success/10 p-3 text-sm font-bold text-success">
              Requête exécutée : {outcome.count} ligne{outcome.count > 1 ? "s" : ""} modifiée{outcome.count > 1 ? "s" : ""}.
            </p>
          )}
          {outcome?.kind === "rows" &&
            (outcome.results.length === 0 ? (
              <p className="rounded-xl bg-muted p-3 text-sm font-bold text-muted-foreground">Aucune ligne ne correspond à cette requête.</p>
            ) : (
              outcome.results.map((result, i) => <ResultTable key={i} result={result} />)
            ))}
        </div>
      </div>
    </section>
  );
}
