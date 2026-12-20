import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatValue } from "@/lib/erp/format";
import { statusTone, valueLabel } from "@/lib/erp/labels";
import { cn } from "@/lib/utils";

/** En-tête de page : surtitre en petites capitales, titre, description, actions. */
export function ErpHeader({ eyebrow, title, description, actions, children }: {
  eyebrow?: string; title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <section className="relative mb-5 overflow-hidden rounded-xl border bg-card px-4 py-4 shadow-soft sm:mb-6 sm:px-7 sm:py-6">
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0 max-w-3xl">
          {eyebrow && <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>}
          <h1 className="mt-1 text-[1.4rem] font-extrabold leading-tight sm:text-[1.85rem]">{title}</h1>
          {description && <div className="mt-1.5 text-sm text-muted-foreground sm:text-[0.95rem]">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

const TONES = {
  good: "bg-success/10 text-success ring-success/25", warn: "bg-warning/10 text-warning ring-warning/30", bad: "bg-destructive/10 text-destructive ring-destructive/25",
  info: "bg-primary/10 text-primary ring-primary/25", muted: "bg-muted text-muted-foreground ring-border", accent: "bg-highlight/15 text-foreground ring-highlight/40",
} as const;

export function Status({ value, label, tone }: { value?: string | null; label?: string; tone?: keyof typeof TONES }) {
  const t = tone ?? statusTone(value);
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ring-1 ring-inset", TONES[t])}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />{label ?? valueLabel(value)}
    </span>
  );
}

export type Kpi = { label: string; value: number | string | null; format?: string; hint?: string; href?: string; tone?: string };

/** Bande d'indicateurs : filets verticaux, chiffres tabulaires, pas de cartes à icônes. */
export function KpiBand({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card shadow-soft [&>*]:-ml-px [&>*]:-mt-px lg:grid-cols-3 2xl:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: Math.min(items.length, 6) }}>
      {items.map((k, i) => {
        const body = (
          <>
            <p className="truncate text-xs font-semibold text-muted-foreground sm:text-[13px]">{k.label}</p>
            <p className={cn("mt-1 whitespace-nowrap font-display text-[1.15rem] font-extrabold leading-none tabular-nums [font-stretch:104%] min-[400px]:text-[1.3rem] sm:text-[1.55rem] sm:[font-stretch:108%] 2xl:text-[1.7rem]",
              k.tone === "bad" && "text-destructive", k.tone === "good" && "text-success", k.tone === "warn" && "text-warning")}>
              {formatValue(k.value, k.format ?? "int")}
            </p>
            {k.hint && <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:text-xs">{k.hint}</p>}
            {k.tone === "accent" && <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-highlight" />}
          </>
        );
        const cls = cn("stagger relative block min-w-0 border-l border-t px-3.5 py-3.5 transition-colors sm:px-5 sm:py-4", "2xl:border-t-0");
        return k.href ? (
          <Link key={k.label} href={k.href} style={{ ["--i" as string]: i }} className={cn(cls, "group hover:bg-muted/60")}>
            {body}<ArrowUpRight aria-hidden className="absolute right-3 top-3 h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </Link>
        ) : <div key={k.label} style={{ ["--i" as string]: i }} className={cls}>{body}</div>;
      })}
    </div>
  );
}

export function Panel({ title, description, actions, children, className, flush }: {
  title?: string; description?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string; flush?: boolean;
}) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-soft", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0"><h2 className="text-base font-bold [font-stretch:105%]">{title}</h2>{description && <p className="text-xs text-muted-foreground">{description}</p>}</div>
          {actions}
        </div>
      )}
      <div className={flush ? "" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}

export type ListRow = { title: string; sub?: string; value?: string | number | null; format?: string; tone?: string; href?: string };

export function RowList({ rows, empty = "Rien à afficher." }: { rows: ListRow[]; empty?: string }) {
  if (!rows.length) return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y">
      {rows.map((r, i) => {
        const value = r.format ? formatValue(r.value, r.format) : r.value != null ? (["submitted", "in_review", "incomplete", "accepted", "rejected", "waitlisted", "enrolled"].includes(String(r.value)) ? <Status value={String(r.value)} /> : valueLabel(String(r.value))) : null;
        const inner = (
          <>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{r.title}</span>{r.sub && <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>}</span>
            {value != null && <span className={cn("shrink-0 text-sm font-bold tabular-nums", r.tone === "bad" && "text-destructive", r.tone === "good" && "text-success", r.tone === "warn" && "text-warning")}>{value}</span>}
          </>
        );
        return (
          <li key={`${r.title}-${i}`}>
            {r.href ? <Link href={r.href} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-muted/60">{inner}</Link> : <div className="flex items-center gap-3 px-5 py-2.5">{inner}</div>}
          </li>
        );
      })}
    </ul>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-card/60 px-6 py-12 text-center">
      <p className="font-bold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
