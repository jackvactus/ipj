"use client";

import { ChevronLeft, ChevronRight, ListOrdered, Loader2, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TOKEN_CLASS, tokenize } from "@/lib/highlight";
import { explainSqlError, openSampleDatabase, type QueryResult } from "@/lib/sqljs";
import { cn } from "@/lib/utils";
import { ResultTable } from "./result-table";

/**
 * L'ordre logique d'exécution d'une requête (section IV.8.5 du support) : chaque étape
 * est réellement exécutée sur la base festival, pour voir la table se transformer.
 */
const STEPS = [
  {
    clause: "FROM / JOIN",
    title: "Étape 1 : former la table de travail",
    text: "La jointure relie chaque participation à son concert grâce à la clé id_concert. On obtient les cachets, les villes et les dates.",
    shown: "FROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert",
    sql: "SELECT p.id_artiste, p.id_concert, p.cachet, c.date, c.lieu, c.ville\nFROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert;",
  },
  {
    clause: "WHERE",
    title: "Étape 2 : filtrer les lignes",
    text: "WHERE ne garde que les concerts à partir du 20 juillet 2025. Il agit ligne par ligne : la somme des cachets n'existe pas encore, on ne peut donc pas filtrer dessus ici.",
    shown: "WHERE c.date >= '2025-07-20'",
    sql: "SELECT p.id_artiste, p.id_concert, p.cachet, c.date, c.lieu, c.ville\nFROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert\nWHERE c.date >= '2025-07-20';",
  },
  {
    clause: "GROUP BY",
    title: "Étape 3 : regrouper par ville",
    text: "GROUP BY crée un groupe par ville. Derrière chaque groupe, les cachets sont « cachés » : ils serviront au calcul de la somme. Ils sont listés ici pour les voir.",
    shown: "GROUP BY c.ville",
    sql: "SELECT c.ville, COUNT(*) AS nb_lignes, GROUP_CONCAT(p.cachet, ' + ') AS cachets_du_groupe\nFROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert\nWHERE c.date >= '2025-07-20'\nGROUP BY c.ville;",
  },
  {
    clause: "HAVING",
    title: "Étape 4 : filtrer les groupes",
    text: "HAVING agit sur les groupes, après le calcul de l'agrégat : on garde les villes dont la somme des cachets dépasse 80 000 €. Bordeaux disparaît : 47 000 + 32 000 = 79 000 €.",
    shown: "HAVING SUM(p.cachet) > 80000",
    sql: "SELECT c.ville, GROUP_CONCAT(p.cachet, ' + ') AS cachets_du_groupe, SUM(p.cachet) AS somme\nFROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert\nWHERE c.date >= '2025-07-20'\nGROUP BY c.ville\nHAVING SUM(p.cachet) > 80000;",
  },
  {
    clause: "SELECT",
    title: "Étape 5 : choisir les colonnes affichées",
    text: "SELECT calcule les résultats finaux : la ville et le total des cachets, renommé total_cachet avec AS.",
    shown: "SELECT c.ville, SUM(p.cachet) AS total_cachet",
    sql: "SELECT c.ville, SUM(p.cachet) AS total_cachet\nFROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert\nWHERE c.date >= '2025-07-20'\nGROUP BY c.ville\nHAVING SUM(p.cachet) > 80000;",
  },
  {
    clause: "ORDER BY",
    title: "Étape 6 : trier",
    text: "ORDER BY trie en dernier : ici par total décroissant. C'est pourquoi il peut utiliser l'alias total_cachet, défini dans le SELECT.",
    shown: "ORDER BY total_cachet DESC;",
    sql: "SELECT c.ville, SUM(p.cachet) AS total_cachet\nFROM Participation p\nJOIN Concert AS c ON p.id_concert = c.id_concert\nWHERE c.date >= '2025-07-20'\nGROUP BY c.ville\nHAVING SUM(p.cachet) > 80000\nORDER BY total_cachet DESC;",
  },
];

const WRITTEN = ["SELECT", "FROM / JOIN", "WHERE", "GROUP BY", "HAVING", "ORDER BY"];

export function SqlPipeline() {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<QueryResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await openSampleDatabase("festival");
        const all = STEPS.map((s) => db.exec(s.sql)[0] ?? { columns: [], values: [] });
        db.close();
        if (!cancelled) setResults(all);
      } catch (e) {
        if (!cancelled) setError(explainSqlError(e instanceof Error ? e.message : String(e)));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const step = STEPS[index];

  return (
    <section aria-label="Ordre d'exécution d'une requête SQL" className="not-prose surface my-8 overflow-hidden">
      <header className="border-b bg-accent/50 px-4 py-3">
        <p className="flex items-center gap-2 font-bold">
          <ListOrdered aria-hidden className="h-5 w-5 text-primary" /> L&apos;ordre réel d&apos;exécution d&apos;une requête
        </p>
        <p className="text-sm text-muted-foreground">
          Le total des cachets par ville, pour les concerts à partir du 20 juillet 2025, en ne gardant que les villes au-delà de 80 000 €.
        </p>
      </header>

      <div className="grid gap-3 border-b px-4 py-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Ordre d&apos;écriture</p>
          <ol className="mt-1.5 flex flex-wrap gap-1.5">
            {WRITTEN.map((c) => (
              <li key={c} className={cn("rounded-md border px-2 py-0.5 font-mono text-xs font-bold", c === step.clause ? "border-highlight bg-highlight/15" : "bg-card")}>
                {c}
              </li>
            ))}
          </ol>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Ordre d&apos;exécution</p>
          <ol className="mt-1.5 flex flex-wrap gap-1.5">
            {STEPS.map((s, i) => (
              <li key={s.clause}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 font-mono text-xs font-bold transition-colors",
                    i === index ? "border-primary bg-primary text-primary-foreground" : i < index ? "bg-accent" : "bg-card hover:bg-accent",
                  )}
                >
                  {i + 1}. {s.clause}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="p-4">
        <p className="font-display text-lg font-bold">{step.title}</p>
        <p className="mt-1">{step.text}</p>
        <pre className="code-panel mt-3 rounded-xl">
          <code>
            {tokenize(step.shown, "sql").map((t, k) => (t.kind === "plain" ? t.text : <span key={k} className={TOKEN_CLASS[t.kind]}>{t.text}</span>))}
          </code>
        </pre>
        {error ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm font-bold text-destructive">
            <TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </p>
        ) : results ? (
          <ResultTable result={results[index]} />
        ) : (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Chargement de la base festival…
          </p>
        )}
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setIndex((i) => i - 1)} disabled={index === 0}>
            <ChevronLeft aria-hidden className="mr-1 h-4 w-4" /> Étape précédente
          </Button>
          <Button size="sm" onClick={() => setIndex((i) => i + 1)} disabled={index === STEPS.length - 1}>
            Étape suivante <ChevronRight aria-hidden className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
