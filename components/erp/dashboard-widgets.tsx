"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { formatValue } from "@/lib/erp/format";
import { cn } from "@/lib/utils";

/** Animations coupées si l'utilisateur les a désactivées (Apparence) ou si son système le demande. */
function calm() {
  return typeof window === "undefined" || document.documentElement.dataset.motion === "false" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Chiffre qui défile jusqu'à sa valeur à l'apparition (900 ms, décélération douce). */
export function CountUp({ value, format }: { value: number; format?: string }) {
  const [shown, setShown] = useState(value);
  const done = useRef(false);
  // Avant le premier affichage : pas de clignotement de la valeur finale.
  useLayoutEffect(() => {
    if (done.current || calm() || !Number.isFinite(value) || value === 0) return;
    done.current = true;
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      const eased = 1 - Math.pow(1 - k, 3);
      const v = value * eased;
      setShown(format === "pct" || format === "dec" ? Math.round(v * 10) / 10 : Math.round(v));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    setShown(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, format]);
  return <>{formatValue(shown, format ?? "int")}</>;
}

export const TONE_HEX: Record<string, string> = {
  blue: "#2563eb", teal: "#0d9488", amber: "#d97706", violet: "#7c3aed", rose: "#e11d48", emerald: "#059669", sky: "#0284c7",
};

/** Mini-courbe en aire dégradée, tracée à l'apparition. */
export function Sparkline({ points, tone = "blue", className }: { points: number[]; tone?: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  if (points.length < 2) return null;
  const w = 300, h = 46, pad = 4; // proportions proches de la carte : échelle uniforme, trait net
  const min = Math.min(...points), max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => [pad + (i * (w - 2 * pad)) / (points.length - 1), h - pad - ((p - min) / span) * (h - 2 * pad)] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const color = TONE_HEX[tone] ?? tone;
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-auto w-full overflow-visible", className)} aria-hidden>
      <defs><linearGradient id={`s${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w - pad},${h} L${pad},${h} Z`} fill={`url(#s${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="spark-draw" />
      <circle cx={lx} cy={ly} r="3.6" fill={color} className="spark-dot" />
    </svg>
  );
}

/** Jauge circulaire en pourcentage, remplie à l'apparition. */
export function Gauge({ value, label, hint, tone = "blue", href }: { value: number | null; label: string; hint?: string; tone?: string; href?: string }) {
  const color = TONE_HEX[tone] ?? tone;
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value));
  const [fill, setFill] = useState(0);
  useEffect(() => { const t = requestAnimationFrame(() => setFill(pct)); return () => cancelAnimationFrame(t); }, [pct]);
  const r = 40, c = 2 * Math.PI * r;
  const body = (
    <>
      <span className="relative grid h-28 w-28 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" stroke={color} strokeOpacity=".12" />
          <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" stroke={color} strokeLinecap="round" strokeDasharray={`${(fill / 100) * c} ${c}`}
            style={{ transition: "stroke-dasharray 1.1s cubic-bezier(.22,1,.36,1)", filter: `drop-shadow(0 2px 6px ${color}55)` }} />
        </svg>
        <span className="text-center">
          <span className="block font-display text-2xl font-extrabold tabular-nums">{value == null ? "—" : <><CountUp value={Math.round(value)} format="int" /><span className="text-sm font-bold text-muted-foreground"> %</span></>}</span>
        </span>
      </span>
      <span className="mt-3 block text-center text-sm font-bold">{label}</span>
      {hint && <span className="mt-0.5 block text-center text-xs text-muted-foreground">{hint}</span>}
    </>
  );
  const cls = "group flex flex-col items-center rounded-2xl p-3 transition-colors";
  return href ? <Link href={href} className={cn(cls, "hover:bg-muted/50")}>{body}</Link> : <div className={cls}>{body}</div>;
}

const DAYS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

/** Calendrier du mois : aujourd'hui entouré, week-ends atténués, navigation mois par mois. */
export function MiniCalendar() {
  const [today, setToday] = useState<Date | null>(null);
  const [offset, setOffset] = useState(0);
  useEffect(() => setToday(new Date()), []);
  if (!today) return <div className="h-[17rem]" />;
  const view = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const lead = (view.getDay() + 6) % 7;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const isToday = (d: number) => offset === 0 && d === today.getDate();
  const title = view.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => setOffset((o) => o - 1)} aria-label="Mois précédent" className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => setOffset(0)} className="rounded-lg px-2 py-1 text-sm font-bold capitalize hover:bg-muted" title="Revenir à aujourd’hui">{title}</button>
        <button type="button" onClick={() => setOffset((o) => o + 1)} aria-label="Mois suivant" className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {DAYS.map((d, i) => <span key={d} className={cn("pb-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground", i > 4 && "text-muted-foreground/60")}>{d}</span>)}
        {cells.map((d, i) => (
          <span key={i} className={cn("mx-auto grid h-9 w-9 place-items-center rounded-full text-sm tabular-nums transition-colors",
            d == null && "invisible",
            d != null && (i % 7 > 4) && "text-muted-foreground/70",
            d != null && isToday(d) ? "bg-gradient-to-br from-primary to-primary/70 font-extrabold text-primary-foreground shadow-soft ring-4 ring-primary/15" : d != null && "hover:bg-muted")}>
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}
