"use client";

import { Check, Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TOWERS = ["Départ (Dep)", "Intermédiaire (Temp)", "Destination (Des)"] as const;
const DISK_NAMES: Record<number, string[]> = {
  3: ["Pdisque", "Mdisque", "Gdisque"],
};
const COLORS = ["bg-highlight", "bg-warning", "bg-primary", "bg-success", "bg-destructive"];

type Move = [from: number, to: number];

/** Solution optimale : 2^n - 1 déplacements. */
function solve(n: number, from = 0, to = 2, via = 1, out: Move[] = []): Move[] {
  if (n === 0) return out;
  solve(n - 1, from, via, to, out);
  out.push([from, to]);
  solve(n - 1, via, to, from, out);
  return out;
}

const initial = (n: number) => [Array.from({ length: n }, (_, i) => n - i), [], []] as number[][];

/**
 * Les tours de Hanoï d'Édouard Lucas (exemple 3 du chapitre 3) : l'étudiant joue,
 * ou regarde l'algorithme résoudre le problème en 2^n - 1 déplacements.
 */
export function Hanoi() {
  const [n, setN] = useState(3);
  const [towers, setTowers] = useState(() => initial(3));
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState("Cliquez sur une tour pour prendre son disque du dessus, puis sur la tour où le poser.");
  const [demo, setDemo] = useState<{ index: number } | null>(null);
  const solution = useMemo(() => solve(n), [n]);
  const minimum = 2 ** n - 1;
  const won = towers[2].length === n;

  const reset = (size = n) => {
    setN(size);
    setTowers(initial(size));
    setSelected(null);
    setMoves(0);
    setDemo(null);
    setMessage("Cliquez sur une tour pour prendre son disque du dessus, puis sur la tour où le poser.");
  };

  const describe = (disk: number, from: number, to: number) => {
    const name = n === 3 ? DISK_NAMES[3][disk - 1] : `le disque ${disk}`;
    return `Déplacer ${name} de ${TOWERS[from].split(" ")[0]} vers ${TOWERS[to].split(" ")[0]}`;
  };

  const move = (from: number, to: number) => {
    const source = towers[from];
    const target = towers[to];
    const disk = source[source.length - 1];
    if (disk === undefined) return false;
    if (target.length && target[target.length - 1] < disk) {
      setMessage("Interdit : un disque ne peut jamais être posé sur un disque plus petit.");
      return false;
    }
    const next = towers.map((t) => [...t]);
    next[from].pop();
    next[to].push(disk);
    setTowers(next);
    setMoves((m) => m + 1);
    setMessage(`${moves + 1}. ${describe(disk, from, to)}.`);
    return true;
  };

  const click = (tower: number) => {
    if (demo || won) return;
    if (selected === null) {
      if (towers[tower].length === 0) return setMessage("Cette tour est vide : choisissez une tour qui porte un disque.");
      setSelected(tower);
      setMessage("Choisissez maintenant la tour où poser ce disque.");
      return;
    }
    if (selected !== tower) move(selected, tower);
    setSelected(null);
  };

  useEffect(() => {
    if (!demo) return;
    if (demo.index >= solution.length) return;
    const timer = setTimeout(() => {
      const [from, to] = solution[demo.index];
      move(from, to);
      setDemo({ index: demo.index + 1 });
    }, 850);
    return () => clearTimeout(timer);
    // move dépend de l'état courant des tours : il est relu à chaque étape.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  const startDemo = () => {
    setTowers(initial(n));
    setMoves(0);
    setSelected(null);
    setMessage("L'algorithme résout le problème : regardez l'ordre des déplacements.");
    setDemo({ index: 0 });
  };

  return (
    <section aria-label="Les tours de Hanoï" className="not-prose surface my-8 overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-accent/50 px-4 py-3">
        <p className="flex items-center gap-2 font-bold">
          <Trophy aria-hidden className="h-5 w-5 text-primary" /> Les tours de Hanoï
        </p>
        <div className="flex items-center gap-1.5 text-sm font-bold">
          Disques :
          {[3, 4, 5].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => reset(size)}
              className={cn("h-8 w-8 rounded-lg border font-bold", size === n ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
              aria-pressed={size === n}
            >
              {size}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 px-3 pt-6 sm:gap-4 sm:px-6">
        {towers.map((disks, t) => (
          <button
            key={t}
            type="button"
            onClick={() => click(t)}
            aria-label={`Tour ${TOWERS[t]}, ${disks.length} disque${disks.length > 1 ? "s" : ""}`}
            className={cn(
              "relative flex h-48 flex-col-reverse items-center rounded-xl pb-2 transition-colors",
              selected === t ? "bg-highlight/15 ring-2 ring-highlight" : "hover:bg-accent/60",
            )}
          >
            <span aria-hidden className="absolute bottom-2 left-1/2 h-40 w-1.5 -translate-x-1/2 rounded-full bg-foreground/30" />
            <span aria-hidden className="relative z-10 h-2 w-full rounded-full bg-foreground/40" />
            {disks.map((disk, i) => (
              <span
                key={disk}
                aria-hidden
                className={cn(
                  "relative z-10 mb-0.5 h-5 rounded-md shadow-soft transition-all duration-300",
                  COLORS[(disk - 1) % COLORS.length],
                  selected === t && i === disks.length - 1 && "-translate-y-3",
                )}
                style={{ width: `${30 + (disk / n) * 65}%` }}
              />
            ))}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 px-3 text-center text-xs font-bold text-muted-foreground sm:gap-4 sm:px-6">
        {TOWERS.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>

      <div className="p-4">
        <p role="status" className={cn("min-h-[3rem] rounded-xl px-3 py-2", won ? "bg-success/15 font-bold text-success" : "bg-accent/60")}>
          {won ? (
            <span className="flex items-center gap-2">
              <Check aria-hidden className="h-5 w-5" />
              {moves === minimum
                ? `Résolu en ${moves} déplacements : c'est le minimum, 2^${n} - 1 = ${minimum}.`
                : `Résolu en ${moves} déplacements. Le minimum est 2^${n} - 1 = ${minimum} : réessayez de l'atteindre !`}
            </span>
          ) : (
            message
          )}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={startDemo} disabled={!!demo && demo.index < solution.length}>
            {demo && demo.index < solution.length ? <Pause aria-hidden className="mr-1.5 h-4 w-4" /> : <Play aria-hidden className="mr-1.5 h-4 w-4" />}
            Voir l&apos;algorithme jouer
          </Button>
          <Button size="sm" variant="outline" onClick={() => reset()}>
            <RotateCcw aria-hidden className="mr-1.5 h-4 w-4" /> Recommencer
          </Button>
          <span className="ml-auto text-sm font-bold text-muted-foreground">
            Déplacements : {moves} · minimum : {minimum}
          </span>
        </div>
      </div>
    </section>
  );
}
