"use client";

import { ChevronLeft, ChevronRight, Footprints, Monitor, Pause, Play, RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { TOKEN_CLASS, tokenize } from "@/lib/highlight";
import { TRACES, type TraceStep, type TraceValue } from "@/lib/content/traces";
import { cn } from "@/lib/utils";

function show(value: TraceValue): string {
  if (value === null) return "?";
  if (typeof value === "boolean") return value ? "vrai" : "faux";
  if (Array.isArray(value)) return value.join(" ");
  return String(value);
}

function Cell({ value, changed }: { value: TraceValue; changed: boolean }) {
  if (Array.isArray(value)) {
    return (
      <span className="flex flex-wrap gap-0.5">
        {value.map((v, i) => (
          <span key={i} className="flex flex-col items-center">
            <span className="min-w-[1.9rem] rounded border bg-card px-1 py-0.5 text-center tabular-nums">{String(v) === "" ? " " : String(v)}</span>
            <span className="text-[0.6rem] text-muted-foreground">{i}</span>
          </span>
        ))}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-block min-w-[3rem] rounded-md border px-2 py-0.5 text-center tabular-nums transition-colors",
        value === null ? "text-muted-foreground" : "bg-card",
        changed && "border-highlight bg-highlight/15 font-bold text-foreground",
      )}
    >
      {show(value)}
    </span>
  );
}

/**
 * Trace d'un algorithme : l'étudiant avance instruction par instruction et voit
 * évoluer la mémoire (les variables) et l'écran, comme dans les traces du support.
 */
export function AlgoTrace({ name }: { name: string }) {
  const program = TRACES[name];
  const [inputs, setInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries((program?.inputs ?? []).map((i) => [i.name, i.value])),
  );
  const [applied, setApplied] = useState(inputs);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const result = useMemo((): { steps: TraceStep[]; error: string | null } => {
    if (!program) return { steps: [], error: null };
    try {
      return { steps: program.run(applied), error: null };
    } catch (error) {
      return { steps: [], error: error instanceof Error ? error.message : "Valeurs invalides." };
    }
  }, [program, applied]);

  const steps = result.steps;
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setIndex((i) => i + 1), 1100);
    return () => clearTimeout(timer);
  }, [playing, index, last]);

  if (!program) return null;

  const restart = () => {
    setPlaying(false);
    setIndex(0);
  };

  const apply = () => {
    setApplied(inputs);
    restart();
  };

  return (
    <section aria-label={`Trace de l'algorithme : ${program.title}`} className="not-prose surface my-8 overflow-hidden">
      <header className="border-b bg-accent/50 px-4 py-3">
        <p className="flex items-center gap-2 font-bold">
          <Footprints aria-hidden className="h-5 w-5 text-primary" /> Trace pas à pas
        </p>
        <p className="mt-0.5 font-display text-lg font-bold leading-snug">{program.title}</p>
        <p className="text-sm text-muted-foreground">{program.description}</p>
      </header>

      {program.inputs && (
        <form
          className="flex flex-wrap items-end gap-3 border-b bg-muted/40 px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          {program.inputs.map((input) => (
            <label key={input.name} className="text-sm font-bold">
              {input.label}
              <input
                value={inputs[input.name] ?? ""}
                onChange={(e) => setInputs((v) => ({ ...v, [input.name]: e.target.value }))}
                inputMode={input.kind === "int" ? "numeric" : "text"}
                className={cn("mt-1 block h-9 rounded-lg border bg-card px-2.5 font-mono text-sm font-normal", input.kind === "list" ? "w-64" : "w-28")}
              />
            </label>
          ))}
          <Button type="submit" size="sm" variant="outline">Appliquer</Button>
        </form>
      )}

      {result.error ? (
        <p className="m-4 flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm font-bold text-destructive">
          <TriangleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {result.error}
        </p>
      ) : (
        step && (
          <div className="space-y-3 p-4">
            <pre className="code-panel m-0 rounded-xl py-3">
              {program.lines.map((line, i) => (
                <div
                  key={i}
                  className={cn(
                    "-mx-4 flex gap-3 px-4 transition-colors sm:-mx-5 sm:px-5",
                    i === step.line && "bg-highlight/25 shadow-[inset_3px_0_0_hsl(var(--highlight))]",
                  )}
                >
                  <span aria-hidden className="w-5 shrink-0 select-none text-right text-ink-foreground/40">{i + 1}</span>
                  <code>
                    {tokenize(line, "algo").map((t, k) =>
                      t.kind === "plain" ? t.text : <span key={k} className={TOKEN_CLASS[t.kind]}>{t.text}</span>,
                    )}
                  </code>
                </div>
              ))}
            </pre>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border bg-card p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Mémoire</p>
                <table className="mt-2 w-full text-sm">
                  <tbody>
                    {program.variables.map((v) => (
                      <tr key={v}>
                        <th scope="row" className="w-1 whitespace-nowrap py-1 pr-3 text-left font-mono font-bold">{v}</th>
                        <td className="py-1 font-mono">
                          <Cell value={step.vars[v] ?? null} changed={step.changed.includes(v)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="overflow-hidden rounded-xl border border-ink-soft bg-ink">
                <p className="flex items-center gap-1.5 border-b border-ink-foreground/10 bg-ink-soft px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-ink-foreground/70">
                  <Monitor aria-hidden className="h-3.5 w-3.5" /> Écran
                </p>
                <pre className="m-0 min-h-[4.5rem] whitespace-pre-wrap px-3 py-2 font-mono text-[0.82rem] text-[hsl(var(--code-str))]">
                  {step.screen.join("\n") || " "}
                </pre>
              </div>
            </div>

            <div>
              <p role="status" className="min-h-[3rem] rounded-xl bg-accent/60 px-3 py-2 text-[0.95rem]">
                <span className="font-bold text-primary">Étape {index + 1} sur {steps.length}. </span>
                {step.note ?? `Ligne ${step.line + 1} exécutée.`}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
                  <ChevronLeft aria-hidden className="mr-1 h-4 w-4" /> Précédent
                </Button>
                <Button size="sm" onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))} disabled={last}>
                  Instruction suivante <ChevronRight aria-hidden className="ml-1 h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPlaying((p) => !p)} disabled={last && !playing}>
                  {playing ? <Pause aria-hidden className="mr-1.5 h-4 w-4" /> : <Play aria-hidden className="mr-1.5 h-4 w-4" />}
                  {playing ? "Pause" : "Lecture automatique"}
                </Button>
                <Button variant="ghost" size="sm" onClick={restart} disabled={index === 0}>
                  <RotateCcw aria-hidden className="mr-1.5 h-4 w-4" /> Recommencer
                </Button>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
              </div>
            </div>
          </div>
        )
      )}
    </section>
  );
}
