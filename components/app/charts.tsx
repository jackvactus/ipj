"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const PRIMARY = "hsl(var(--primary))";
const GRID = "hsl(var(--border))";
const TEXT = "hsl(var(--muted-foreground))";

const tooltip = {
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 8,
    color: "hsl(var(--popover-foreground))",
  },
  cursor: { fill: "hsl(var(--muted))" },
};

export type ChartDatum = { label: string; value: number };

export function ChartCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 surface p-5">
      <h2 className="font-bold">{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4 h-60">{children}</div>
    </section>
  );
}

export function SimpleBarChart({ data, name }: { data: ChartDatum[]; name: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: -24, right: 4, top: 4 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tick={{ fill: TEXT, fontSize: 12 }} tickLine={false} axisLine={false} />
        <YAxis allowDecimals={false} tick={{ fill: TEXT, fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip {...tooltip} />
        <Bar dataKey="value" name={name} fill={PRIMARY} radius={[6, 6, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SimpleAreaChart({ data, name }: { data: ChartDatum[]; name: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left: -24, right: 4, top: 4 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="label" tick={{ fill: TEXT, fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis allowDecimals={false} tick={{ fill: TEXT, fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip {...tooltip} cursor={{ stroke: GRID }} />
        <Area dataKey="value" name={name} stroke={PRIMARY} strokeWidth={2} fill={PRIMARY} fillOpacity={0.15} type="monotone" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
