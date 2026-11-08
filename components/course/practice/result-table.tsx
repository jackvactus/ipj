import { formatCell, type QueryResult } from "@/lib/sqljs";
import { cn } from "@/lib/utils";

/** Résultat d'une requête, présenté comme dans DB Browser for SQLite. */
export function ResultTable({ result, highlight }: { result: QueryResult; highlight?: (row: number) => boolean }) {
  const count = result.values.length;
  return (
    <div className="mt-2">
      <div className="max-h-80 overflow-auto rounded-xl border">
        <table className="w-full border-collapse text-left font-mono text-[0.8rem]">
          <thead className="sticky top-0 bg-muted">
            <tr>
              <th scope="col" className="w-8 border-b px-2 py-1.5 text-right font-sans text-xs font-semibold text-muted-foreground">#</th>
              {result.columns.map((c, i) => (
                <th key={`${c}-${i}`} scope="col" className="whitespace-nowrap border-b px-2.5 py-1.5 font-bold text-foreground">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.values.map((row, r) => (
              <tr key={r} className={cn("odd:bg-card even:bg-muted/30", highlight?.(r) && "!bg-highlight/15")}>
                <td className="border-b px-2 py-1 text-right font-sans text-xs text-muted-foreground">{r + 1}</td>
                {row.map((cell, c) => (
                  <td
                    key={c}
                    className={cn(
                      "whitespace-nowrap border-b px-2.5 py-1",
                      typeof cell === "number" && "text-right tabular-nums",
                      cell === null && "italic text-muted-foreground",
                    )}
                  >
                    {formatCell(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs font-bold text-muted-foreground">
        {count} ligne{count > 1 ? "s" : ""} · {result.columns.length} colonne{result.columns.length > 1 ? "s" : ""}
      </p>
    </div>
  );
}
