import type { ReactNode } from "react";

/* Primitives de dessin : les couleurs viennent du thème, les schémas suivent donc le mode sombre. */

// Classes composées dynamiquement, citées ici pour que Tailwind les génère :
// stroke-primary stroke-highlight stroke-success stroke-destructive fill-primary fill-highlight fill-success fill-destructive

export const SURFACE = "fill-card stroke-foreground/45";
export const SOFT = "fill-muted stroke-foreground/30";
export const TINT = "fill-accent stroke-primary";
export const SOLID = "fill-primary stroke-primary";
export const WARM = "fill-highlight stroke-highlight";
export const WARM_TINT = "fill-highlight/15 stroke-highlight";
export const GOOD = "fill-success/15 stroke-success";
export const BAD = "fill-destructive/10 stroke-destructive";

export function Svg({ h = 270, w = 480, children }: { h?: number; w?: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="illus block h-auto w-full">
      {children}
    </svg>
  );
}

export function Box({
  x, y, w, h, r = 6, c = SURFACE, dash,
}: { x: number; y: number; w: number; h: number; r?: number; c?: string; dash?: boolean }) {
  return <rect x={x} y={y} width={w} height={h} rx={r} className={c} strokeWidth={1.5} strokeDasharray={dash ? "5 4" : undefined} />;
}

export function Dot({ x, y, r = 5, c = SOLID }: { x: number; y: number; r?: number; c?: string }) {
  return <circle cx={x} cy={y} r={r} className={c} strokeWidth={1.5} />;
}

export function T({
  x, y, children, s = 15, a = "middle", b = false, c = "fill-foreground", mono = false,
}: { x: number; y: number; children: ReactNode; s?: number; a?: "start" | "middle" | "end"; b?: boolean; c?: string; mono?: boolean }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={s}
      textAnchor={a}
      fontWeight={b ? 700 : 400}
      className={c}
      style={mono ? { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", whiteSpace: "pre" } : undefined}
    >
      {children}
    </text>
  );
}

export function L({ x1, y1, x2, y2, c = "stroke-primary", dash }: { x1: number; y1: number; x2: number; y2: number; c?: string; dash?: boolean }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} className={c} strokeWidth={1.5} strokeDasharray={dash ? "5 4" : undefined} />;
}

/** Flèche droite. */
export function Arrow({
  x1, y1, x2, y2, c = "primary", dash, anim,
}: { x1: number; y1: number; x2: number; y2: number; c?: "primary" | "highlight" | "foreground" | "success" | "destructive"; dash?: boolean; anim?: boolean }) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const tip = (delta: number) => `${(x2 - 9 * Math.cos(angle + delta)).toFixed(1)},${(y2 - 9 * Math.sin(angle + delta)).toFixed(1)}`;
  const stroke = c === "foreground" ? "stroke-foreground/60" : `stroke-${c}`;
  const fill = c === "foreground" ? "fill-foreground/60" : `fill-${c}`;
  return (
    <>
      <line
        x1={x1}
        y1={y1}
        x2={x2 - 6 * Math.cos(angle)}
        y2={y2 - 6 * Math.sin(angle)}
        className={`${stroke} ${anim ? "anim-dash" : ""}`}
        strokeWidth={1.8}
        strokeDasharray={dash || anim ? "5 4" : undefined}
      />
      <polygon points={`${x2},${y2} ${tip(0.45)} ${tip(-0.45)}`} className={fill} />
    </>
  );
}

/** Flèche suivant un chemin (coudes), avec pointe sur le dernier segment. */
export function PathArrow({ points, c = "primary", dash }: { points: [number, number][]; c?: "primary" | "highlight" | "foreground" | "success" | "destructive"; dash?: boolean }) {
  const d = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  const [x1, y1] = points[points.length - 2];
  const [x2, y2] = points[points.length - 1];
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const tip = (delta: number) => `${(x2 - 9 * Math.cos(angle + delta)).toFixed(1)},${(y2 - 9 * Math.sin(angle + delta)).toFixed(1)}`;
  const stroke = c === "foreground" ? "stroke-foreground/60" : `stroke-${c}`;
  const fill = c === "foreground" ? "fill-foreground/60" : `fill-${c}`;
  return (
    <>
      <path d={d} className={`fill-none ${stroke}`} strokeWidth={1.8} strokeDasharray={dash ? "5 4" : undefined} />
      <polygon points={`${x2},${y2} ${tip(0.45)} ${tip(-0.45)}`} className={fill} />
    </>
  );
}

/** Étiquette arrondie pleine. */
export function Tag({ x, y, w, children, c = SOLID, s = 13 }: { x: number; y: number; w: number; children: ReactNode; c?: string; s?: number }) {
  const text = c === SOLID ? "fill-primary-foreground" : c === WARM ? "fill-highlight-foreground" : "fill-foreground";
  return (
    <>
      <Box x={x} y={y} w={w} h={24} r={12} c={c} />
      <T x={x + w / 2} y={y + 16.5} s={s} b c={text}>
        {children}
      </T>
    </>
  );
}

/* Symboles des organigrammes (figure de la page 34 du support). */

export function Terminal({ x, y, w = 110, label, c = SURFACE }: { x: number; y: number; w?: number; label: string; c?: string }) {
  return (
    <>
      <Box x={x - w / 2} y={y - 15} w={w} h={30} r={15} c={c} />
      <T x={x} y={y + 5} s={13.5} b>{label}</T>
    </>
  );
}

export function Para({ x, y, w = 150, label, c = TINT, s = 13 }: { x: number; y: number; w?: number; label: string; c?: string; s?: number }) {
  const h = 30;
  return (
    <>
      <path d={`M${x - w / 2 + 12} ${y - h / 2}h${w}l-24 ${h}h${-w}Z`} className={c} strokeWidth={1.5} />
      <T x={x} y={y + 5} s={s} mono>{label}</T>
    </>
  );
}

export function Rect({ x, y, w = 140, label, c = SURFACE, s = 13 }: { x: number; y: number; w?: number; label: string; c?: string; s?: number }) {
  return (
    <>
      <Box x={x - w / 2} y={y - 15} w={w} h={30} r={3} c={c} />
      <T x={x} y={y + 5} s={s} mono>{label}</T>
    </>
  );
}

export function Diamond({ x, y, w = 120, h = 56, label, c = WARM_TINT, s = 13 }: { x: number; y: number; w?: number; h?: number; label: string; c?: string; s?: number }) {
  return (
    <>
      <path d={`M${x} ${y - h / 2}L${x + w / 2} ${y}L${x} ${y + h / 2}L${x - w / 2} ${y}Z`} className={c} strokeWidth={1.5} />
      <T x={x} y={y + 5} s={s} mono>{label}</T>
    </>
  );
}

export function EndTriangle({ x, y, size = 44 }: { x: number; y: number; size?: number }) {
  return (
    <>
      <path d={`M${x - size / 2} ${y}h${size}l${-size / 2} ${size * 0.8}Z`} className={SURFACE} strokeWidth={1.5} />
      <T x={x} y={y + size * 0.32} s={12.5} b>Fin</T>
    </>
  );
}

/** Petite table relationnelle : en-tête et quelques lignes. */
export function MiniTable({
  x, y, title, columns, rows, widths, pk = [], fk = [], highlightRows = [], highlightCols = [], dimRows = [], s = 12,
}: {
  x: number;
  y: number;
  title?: string;
  columns: string[];
  rows: (string | number)[][];
  widths: number[];
  pk?: number[];
  fk?: number[];
  highlightRows?: number[];
  highlightCols?: number[];
  dimRows?: number[];
  s?: number;
}) {
  const rh = s + 9;
  const width = widths.reduce((a, b) => a + b, 0);
  const top = title ? y + 20 : y;
  let cx = x;
  const starts = widths.map((w) => {
    const start = cx;
    cx += w;
    return start;
  });
  return (
    <g>
      {title && <T x={x + width / 2} y={y + 13} s={s + 1} b>{title}</T>}
      {highlightCols.map((c) => (
        <rect key={`hc${c}`} x={starts[c]} y={top} width={widths[c]} height={rh * (rows.length + 1)} className="fill-highlight/15" />
      ))}
      <rect x={x} y={top} width={width} height={rh} className="fill-accent stroke-primary/60" strokeWidth={1} />
      {rows.map((_, r) =>
        highlightRows.includes(r) ? (
          <rect key={`hr${r}`} x={x} y={top + rh * (r + 1)} width={width} height={rh} className="fill-highlight/20" />
        ) : null,
      )}
      <rect x={x} y={top} width={width} height={rh * (rows.length + 1)} className="fill-none stroke-foreground/35" strokeWidth={1} />
      {columns.map((c, i) => (
        <g key={c + i}>
          {i > 0 && <line x1={starts[i]} y1={top} x2={starts[i]} y2={top + rh * (rows.length + 1)} className="stroke-foreground/20" strokeWidth={1} />}
          <T x={starts[i] + widths[i] / 2} y={top + rh - 6} s={s} b c={fk.includes(i) ? "fill-primary italic" : "fill-foreground"} mono>
            {c}
          </T>
          {pk.includes(i) && <line x1={starts[i] + 6} y1={top + rh - 3} x2={starts[i] + widths[i] - 6} y2={top + rh - 3} className="stroke-foreground" strokeWidth={1.2} />}
          {fk.includes(i) && !pk.includes(i) && (
            <line x1={starts[i] + 6} y1={top + rh - 3} x2={starts[i] + widths[i] - 6} y2={top + rh - 3} className="stroke-primary" strokeWidth={1.2} strokeDasharray="3 2" />
          )}
        </g>
      ))}
      {rows.map((row, r) => (
        <g key={r} className={dimRows.includes(r) ? "opacity-35" : undefined}>
          <line x1={x} y1={top + rh * (r + 1)} x2={x + width} y2={top + rh * (r + 1)} className="stroke-foreground/15" strokeWidth={1} />
          {row.map((v, i) => (
            <T key={i} x={starts[i] + widths[i] / 2} y={top + rh * (r + 2) - 6} s={s} mono>
              {v}
            </T>
          ))}
        </g>
      ))}
    </g>
  );
}
