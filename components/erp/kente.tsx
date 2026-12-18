import { cn } from "@/lib/utils";

/**
 * Bande tissée inspirée du kente éwé : des blocs de chaîne et de trame,
 * toujours les mêmes pour une même graine (module, établissement, document).
 */
const COLORS = ["#01204f", "#0b4fa8", "#e9a93a", "#f6bf4c", "#ffffff", "#123a78"];

function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function Kente({ seed = "gnosis", className, height = 10 }: { seed?: string; className?: string; height?: number }) {
  const rand = seeded(seed);
  const blocks: { x: number; w: number; color: string; weft: boolean }[] = [];
  let x = 0;
  while (x < 240) {
    const w = 4 + Math.floor(rand() * 4) * 4;
    blocks.push({ x, w, color: COLORS[Math.floor(rand() * 4)], weft: rand() < 0.45 });
    x += w;
  }
  return (
    <svg viewBox={`0 0 240 ${height}`} preserveAspectRatio="none" className={cn("block w-full", className)} style={{ height }} aria-hidden>
      {blocks.map((b) => (
        <g key={b.x}>
          <rect x={b.x} y={0} width={b.w} height={height} fill={b.color} />
          {b.weft && Array.from({ length: Math.floor(b.w / 2) }, (_, i) => (
            <rect key={i} x={b.x + i * 2} y={i % 2 ? height * 0.25 : height * 0.55} width={1} height={height * 0.2} fill={b.color === "#e9a93a" || b.color === "#f6bf4c" ? "#01204f" : "#f6bf4c"} opacity={0.9} />
          ))}
        </g>
      ))}
    </svg>
  );
}
