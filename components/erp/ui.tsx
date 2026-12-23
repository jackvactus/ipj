import Link from "next/link";
import { Activity, AlertTriangle, ArrowUpRight, BarChart3, BookOpen, CalendarCheck, ChevronRight, GraduationCap, Inbox, TrendingDown, TrendingUp, Users, Wallet } from "lucide-react";
import { CountUp, Sparkline } from "@/components/erp/dashboard-widgets";
import { formatValue } from "@/lib/erp/format";
import { statusTone, valueLabel } from "@/lib/erp/labels";
import { cn } from "@/lib/utils";

/** En-tête de page : surtitre en petites capitales, titre, description, actions. */
export function ErpHeader({ eyebrow, title, description, actions, children }: {
  eyebrow?: string; title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <section className="erp-hero relative mb-5 overflow-hidden rounded-2xl border bg-card px-4 py-5 shadow-soft sm:mb-7 sm:px-8 sm:py-7">
      <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 h-40 w-72 rounded-full bg-highlight/10 blur-3xl" />
      <span aria-hidden className="absolute inset-y-5 left-0 w-1 rounded-r-full bg-gradient-to-b from-primary to-highlight sm:inset-y-7" />
      <div className="relative flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0 max-w-3xl">
          {eyebrow && <p className="inline-flex items-center gap-2 rounded-full bg-primary/[0.08] px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-primary"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-highlight" />{eyebrow}</p>}
          <h1 className="mt-2 text-[1.5rem] font-extrabold leading-tight tracking-tight sm:text-[2rem]">{title}</h1>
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

export type Kpi = { label: string; value: number | string | null; format?: string; hint?: string; href?: string; tone?: string; spark?: number[]; trend?: number | null; icon?: keyof typeof KPI_ICONS };

const KPI_ICONS = {
  students: GraduationCap, staff: Users, money: Wallet, percent: Activity, alert: AlertTriangle, calendar: CalendarCheck, book: BookOpen, chart: BarChart3, inbox: Inbox,
} as const;

/** Palette vive des indicateurs : la couleur suit le rang, sauf alerte (rouge) ou vigilance (orange). */
const KPI_COLORS = ["blue", "teal", "violet", "amber", "emerald", "sky"] as const;
const KPI_STYLE: Record<string, { chip: string; bar: string }> = {
  blue: { chip: "bg-blue-500/10 text-blue-600 dark:text-blue-300", bar: "from-blue-500 to-blue-500/10" },
  teal: { chip: "bg-teal-500/10 text-teal-600 dark:text-teal-300", bar: "from-teal-500 to-teal-500/10" },
  violet: { chip: "bg-violet-500/10 text-violet-600 dark:text-violet-300", bar: "from-violet-500 to-violet-500/10" },
  amber: { chip: "bg-amber-500/15 text-amber-600 dark:text-amber-300", bar: "from-amber-500 to-amber-500/10" },
  emerald: { chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300", bar: "from-emerald-500 to-emerald-500/10" },
  sky: { chip: "bg-sky-500/10 text-sky-600 dark:text-sky-300", bar: "from-sky-500 to-sky-500/10" },
  rose: { chip: "bg-rose-500/10 text-rose-600 dark:text-rose-300", bar: "from-rose-500 to-rose-500/10" },
};

/** Icône déduite du libellé quand la donnée ne la précise pas (tableaux de bord calculés par la base). */
function kpiIcon(k: Kpi) {
  if (k.icon) return KPI_ICONS[k.icon];
  const l = k.label.toLowerCase();
  if (k.tone === "bad") return AlertTriangle;
  if (k.format === "xof" || /encaiss|factur|paie|caisse|dépens|solde|montant/.test(l)) return Wallet;
  if (k.format === "pct" || /taux|présence|recouvrement/.test(l)) return Activity;
  if (/étudiant|inscrit|candidat/.test(l)) return GraduationCap;
  if (/personnel|enseignant|agent|employ/.test(l)) return Users;
  if (/livre|prêt|biblioth/.test(l)) return BookOpen;
  if (/absen|appel|jour|congé|rendez/.test(l)) return CalendarCheck;
  if (/demande|attente|traiter/.test(l)) return Inbox;
  return BarChart3;
}

/** Bande d'indicateurs : pastille colorée, chiffre animé, tendance et mini-courbe quand la série existe. */
/** Colonnes sur grand écran sans carte isolée : 4 → 4, 5 → 3 + 2, 7 → 4 + 3, 8 → 4 + 4. */
const kpiColumns = (n: number) => (n <= 4 ? n : n === 5 || n % 3 === 0 ? 3 : 4);

export function KpiBand({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:[grid-template-columns:repeat(var(--l),minmax(0,1fr))] 2xl:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
      style={{ ["--l" as string]: Math.max(1, kpiColumns(items.length)), ["--n" as string]: items.length <= 6 ? Math.max(1, items.length) : kpiColumns(items.length) }}>
      {items.map((k, i) => {
        const color = k.tone === "bad" ? "rose" : k.tone === "warn" ? "amber" : KPI_COLORS[i % KPI_COLORS.length];
        const style = KPI_STYLE[color];
        const Icon = kpiIcon(k);
        const numeric = typeof k.value === "number" && Number.isFinite(k.value);
        const body = (
          <>
            <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r", style.bar)} />
            <span aria-hidden className={cn("pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-60 blur-2xl transition-transform duration-500 group-hover:scale-125", style.chip)} />
            <span className="relative flex items-start justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-semibold text-muted-foreground sm:text-[13px]">{k.label}</span>
              <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6", style.chip)}><Icon aria-hidden className="h-[1.1rem] w-[1.1rem]" /></span>
            </span>
            <span className="relative mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className={cn("whitespace-nowrap font-display text-[1.2rem] font-extrabold leading-none tabular-nums [font-stretch:104%] min-[400px]:text-[1.35rem] sm:text-[1.6rem] sm:[font-stretch:108%] 2xl:text-[1.75rem]",
                k.tone === "bad" && "text-destructive", k.tone === "good" && "text-success", k.tone === "warn" && "text-warning")}>
                {numeric ? <CountUp value={k.value as number} format={k.format} /> : formatValue(k.value, k.format ?? "int")}
              </span>
              {k.trend != null && Number.isFinite(k.trend) && (
                <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums", k.trend >= 0 ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive")}>
                  {k.trend >= 0 ? <TrendingUp aria-hidden className="h-3 w-3" /> : <TrendingDown aria-hidden className="h-3 w-3" />}{k.trend >= 0 ? "+" : ""}{k.trend.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %
                </span>
              )}
            </span>
            {k.spark && k.spark.length > 1 ? <Sparkline points={k.spark} tone={color} className="relative mt-2" /> : null}
            {k.hint && <p className="relative mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground sm:text-xs">{k.hint}</p>}
          </>
        );
        const cls = "stagger group relative block min-w-0 overflow-hidden rounded-2xl border bg-card px-4 py-4 shadow-soft transition-[transform,box-shadow,border-color] duration-300 sm:px-5 sm:py-5";
        return k.href ? (
          <Link key={k.label} href={k.href} style={{ ["--i" as string]: i }} className={cn(cls, "hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift")}>
            {body}<ArrowUpRight aria-hidden className="absolute bottom-3 right-3 h-4 w-4 text-muted-foreground opacity-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary group-hover:opacity-100" />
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
    <section className={cn("overflow-hidden rounded-2xl border bg-card shadow-soft transition-shadow duration-300 hover:shadow-lift", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-r from-muted/50 to-transparent px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0"><h2 className="flex items-center gap-2 text-base font-bold [font-stretch:105%]"><span aria-hidden className="h-4 w-1 rounded-full bg-gradient-to-b from-primary to-highlight" />{title}</h2>{description && <p className="text-xs text-muted-foreground">{description}</p>}</div>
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
            {r.href ? <Link href={r.href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-primary/[0.04]">{inner}<ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" /></Link> : <div className="flex items-center gap-3 px-5 py-3">{inner}</div>}
          </li>
        );
      })}
    </ul>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
      <p className="font-bold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
