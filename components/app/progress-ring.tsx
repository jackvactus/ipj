import { cn } from "@/lib/utils";

/** Anneau de progression. Sa couleur suit celle du texte de son parent. */
export function ProgressRing({
  value, size = 112, stroke = 10, label, className,
}: { value: number; size?: number; stroke?: number; label: string; className?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          className="ring-draw"
          style={{ "--ring-from": circumference } as React.CSSProperties}
        />
      </svg>
      <span className="absolute font-display text-2xl font-extrabold">{Math.round(clamped)} %</span>
    </div>
  );
}
