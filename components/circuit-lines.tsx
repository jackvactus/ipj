import { cn } from "@/lib/utils";

const PATHS = [
  "M-20 300 L120 300 L190 230 L330 230 L400 160 L560 160",
  "M-20 340 L150 340 L220 270 L360 270 L430 200 L560 200",
  "M-20 380 L180 380 L250 310 L390 310 L460 240 L560 240",
];

const NODES = [[190, 230], [330, 230], [220, 270], [360, 270], [250, 310], [390, 310]];

/** Circuits inspirés du logo, parcourus par une impulsion lumineuse. Purement décoratif. */
export function CircuitLines({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 540 460" preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none", className)}>
      {PATHS.map((d) => <path key={d} d={d} className="circuit-line" />)}
      {PATHS.map((d, index) => (
        <path key={`${d}-pulse`} d={d} className="circuit-pulse" style={{ animationDelay: `${index * -2.3}s` }} />
      ))}
      {NODES.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" className="circuit-node" />)}
    </svg>
  );
}
