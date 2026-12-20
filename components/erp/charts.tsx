"use client";

import { Table2, BarChart3 } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatValue } from "@/lib/erp/format";
import { cn } from "@/lib/utils";

export type ChartSpec = { title: string; kind: "bar" | "hbar" | "line" | "donut"; format?: string; series: string[]; data: { label: string; values: (number | null)[] }[] };

/** Ordre fixe des couleurs (palette validée pour le daltonisme et le contraste) : la couleur suit la série, jamais son rang. */
const SERIES = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];
const AXIS = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

function compact(value: number, format?: string) {
  if (format === "xof" && Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M`;
  if (format === "xof" && Math.abs(value) >= 1_000) return `${Math.round(value / 1000).toLocaleString("fr-FR")} k`;
  if (format === "pct") return `${value} %`;
  return value.toLocaleString("fr-FR");
}

function Tip({ active, payload, label, format }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; format?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-lift">
      {label && <p className="mb-1 font-bold">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 tabular-nums">
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span><span className="ml-auto pl-3 font-bold">{formatValue(p.value, format)}</span>
        </p>
      ))}
    </div>
  );
}

function Legend({ names }: { names: string[] }) {
  if (names.length < 2) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {names.map((n, i) => <li key={n} className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[i % 4] }} />{n}</li>)}
    </ul>
  );
}

export function Chart({ spec, height = 240 }: { spec: ChartSpec; height?: number }) {
  const [table, setTable] = useState(false);
  const rows = spec.data.map((d) => Object.fromEntries([["label", d.label], ...spec.series.map((s, i) => [s, d.values[i] == null ? null : Number(d.values[i])])]));
  const empty = spec.data.length === 0 || spec.data.every((d) => d.values.every((v) => !v));

  let donut = spec.data.map((d) => ({ label: d.label, value: Number(d.values[0] ?? 0) })).filter((d) => d.value > 0);
  if (spec.kind === "donut" && donut.length > 4) donut = [...donut.slice(0, 3), { label: "Autres", value: donut.slice(3).reduce((a, b) => a + b.value, 0) }];
  const total = donut.reduce((a, b) => a + b.value, 0);

  return (
    <figure className="min-w-0">
      <figcaption className="mb-3 flex items-start justify-between gap-2">
        <span className="text-sm font-bold">{spec.title}</span>
        {!empty && (
          <button type="button" onClick={() => setTable((t) => !t)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground" aria-pressed={table}>
            {table ? <BarChart3 aria-hidden className="h-3.5 w-3.5" /> : <Table2 aria-hidden className="h-3.5 w-3.5" />}{table ? "Graphique" : "Tableau"}
          </button>
        )}
      </figcaption>
      {empty ? (
        <p className="grid place-items-center rounded-md bg-muted/50 text-sm text-muted-foreground" style={{ height }}>Pas encore de données.</p>
      ) : table ? (
        <div className="overflow-auto rounded-md border" style={{ maxHeight: height + 30 }}>
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr><th className="px-3 py-1.5 font-semibold" />{spec.series.map((s) => <th key={s} className="px-3 py-1.5 text-right font-semibold">{s}</th>)}</tr></thead>
            <tbody className="divide-y">{spec.data.map((d) => <tr key={d.label}><td className="px-3 py-1.5">{d.label}</td>{spec.series.map((s, i) => <td key={s} className="px-3 py-1.5 text-right tabular-nums">{formatValue(d.values[i], spec.format)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : spec.kind === "donut" ? (
        <div className="flex flex-wrap items-center gap-6" style={{ minHeight: height }}>
          <div className="relative h-[180px] w-[180px] shrink-0">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={donut} dataKey="value" nameKey="label" innerRadius={58} outerRadius={86} paddingAngle={2} stroke="hsl(var(--card))" strokeWidth={2} isAnimationActive>
                  {donut.map((d, i) => <Cell key={d.label} fill={SERIES[i % 4]} />)}
                </Pie>
                <Tooltip content={<Tip format={spec.format} />} />
              </PieChart>
            </ResponsiveContainer>
            <span className="pointer-events-none absolute inset-0 grid place-items-center text-center"><span><span className="block text-xs text-muted-foreground">Total</span><span className="block text-sm font-extrabold tabular-nums">{compact(total, spec.format)}</span></span></span>
          </div>
          <ul className="min-w-[10rem] flex-1 space-y-2 text-sm">
            {donut.map((d, i) => (
              <li key={d.label} className="flex items-center gap-2">
                <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: SERIES[i % 4] }} />
                <span className="truncate">{d.label}</span>
                <span className="ml-auto pl-3 font-bold tabular-nums">{formatValue(d.value, spec.format)}</span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{Math.round((100 * d.value) / total)} %</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <Legend names={spec.series} />
          <div style={{ height: spec.kind === "hbar" ? Math.max(height, spec.data.length * (spec.series.length > 1 ? 34 : 26) + 30) : height }}>
            <ResponsiveContainer>
              {spec.kind === "line" ? (
                <LineChart data={rows} margin={{ top: 6, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
                  <YAxis tick={AXIS} tickLine={false} axisLine={false} width={spec.format === "pct" ? 54 : 46} tickFormatter={(v) => compact(v, spec.format)} domain={spec.format === "pct" ? [(min: number) => Math.max(0, Math.floor(min - 5)), 100] : ["auto", "auto"]} />
                  <Tooltip content={<Tip format={spec.format} />} cursor={{ stroke: "hsl(var(--muted-foreground))", strokeDasharray: "3 3" }} />
                  {spec.series.map((s, i) => <Line key={s} dataKey={s} name={s} stroke={SERIES[i % 4]} strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: SERIES[i % 4] }} activeDot={{ r: 5, stroke: "hsl(var(--card))", strokeWidth: 2 }} />)}
                </LineChart>
              ) : (
                <BarChart data={rows} layout={spec.kind === "hbar" ? "vertical" : "horizontal"} margin={{ top: 6, right: 12, bottom: 0, left: 0 }} barGap={2} barCategoryGap={spec.kind === "hbar" ? "22%" : "28%"}>
                  <CartesianGrid vertical={spec.kind === "hbar"} horizontal={spec.kind !== "hbar"} stroke="hsl(var(--border))" />
                  {spec.kind === "hbar" ? (
                    <>
                      <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v) => compact(v, spec.format)} />
                      <YAxis type="category" dataKey="label" tick={AXIS} tickLine={false} axisLine={false} width={110} />
                    </>
                  ) : (
                    <>
                      <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval={0} angle={rows.length > 8 ? -30 : 0} textAnchor={rows.length > 8 ? "end" : "middle"} height={rows.length > 8 ? 48 : 28} />
                      <YAxis tick={AXIS} tickLine={false} axisLine={false} width={spec.format === "pct" ? 54 : 46} tickFormatter={(v) => compact(v, spec.format)} />
                    </>
                  )}
                  <Tooltip content={<Tip format={spec.format} />} cursor={{ fill: "hsl(var(--muted))", opacity: 0.6 }} />
                  {spec.series.map((s, i) => (
                    <Bar key={s} dataKey={s} name={s} fill={SERIES[i % 4]} maxBarSize={spec.kind === "hbar" ? 14 : 26} radius={spec.kind === "hbar" ? [0, 4, 4, 0] : [4, 4, 0, 0]} stroke="hsl(var(--card))" strokeWidth={1} />
                  ))}
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </>
      )}
    </figure>
  );
}

export function ChartGrid({ charts, className }: { charts: ChartSpec[]; className?: string }) {
  return <div className={cn("grid gap-4 lg:grid-cols-2", className)}>{charts.map((c) => <div key={c.title} className="min-w-0 rounded-xl border bg-card p-4 shadow-soft sm:p-5"><Chart spec={c} /></div>)}</div>;
}
