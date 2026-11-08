import type { HeatCell } from "@/lib/gamification";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";

const ROWS = ["Lun", "", "Mer", "", "Ven", "", "Dim"];

/** Écrites en toutes lettres : Tailwind ne conserve que les classes qu'il lit dans le code. */
const HEAT = ["heat-0", "heat-1", "heat-2", "heat-3", "heat-4"];

const label = (cell: HeatCell) => {
  const [year, month, day] = cell.key.split("-");
  return `${day}/${month}/${year} : ${cell.count ? plural(cell.count, "activité") : "aucune activité"}`;
};

/** Calendrier d'activité, une case par jour. */
export function ActivityHeatmap({ grid }: { grid: HeatCell[][] }) {
  return (
    <div>
      {/* De droite à gauche : sur téléphone, les semaines récentes sont visibles d'emblée. */}
      <div className="scrollbar-thin overflow-x-auto pb-2 [direction:rtl]">
        <div className="flex w-max gap-1 [direction:ltr]">
          <div aria-hidden className="mr-1 grid grid-rows-7 gap-1 text-[0.7rem] font-bold text-muted-foreground">
            {ROWS.map((row, index) => <span key={index} className="flex h-[1.1rem] items-center">{row}</span>)}
          </div>
          {grid.map((week, column) => (
            <div key={week[0].key} className="stagger grid grid-rows-7 gap-1" style={{ "--i": column / 4 } as React.CSSProperties}>
              {week.map((cell) => (
                <span
                  key={cell.key}
                  title={cell.isFuture ? undefined : label(cell)}
                  className={cn("h-[1.1rem] w-[1.1rem] rounded-[4px]", cell.isFuture ? "opacity-0" : HEAT[cell.level])}
                >
                  {!cell.isFuture && cell.count > 0 && <span className="sr-only">{label(cell)}</span>}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p aria-hidden className="mt-2 flex items-center justify-end gap-1 text-xs text-muted-foreground">
        Moins
        {HEAT.map((level) => <span key={level} className={cn("h-3 w-3 rounded-[3px]", level)} />)}
        Plus
      </p>
    </div>
  );
}
