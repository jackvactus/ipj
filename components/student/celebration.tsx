"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

const STORAGE_KEY = "ic3-badges-seen";
const COLORS = ["hsl(var(--primary))", "hsl(var(--highlight))", "hsl(var(--warning))", "hsl(var(--success))"];

type Piece = { left: number; delay: number; duration: number; rotate: number; color: string; round: boolean };

const makePieces = (): Piece[] =>
  Array.from({ length: 56 }, (_, index) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 1.7 + Math.random() * 1.3,
    rotate: Math.random() * 720 - 360,
    color: COLORS[index % COLORS.length],
    round: index % 3 === 0,
  }));

/**
 * Salue les succès obtenus depuis la dernière visite. À la toute première
 * visite, ce qui est déjà acquis est enregistré en silence.
 */
export function Celebration({ earned }: { earned: { id: string; title: string }[] }) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    let seen: string[] | null = null;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      seen = stored ? JSON.parse(stored) : null;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(earned.map((b) => b.id)));
    } catch {
      return;
    }
    if (!Array.isArray(seen)) return;

    const known = new Set(seen);
    const fresh = earned.filter((b) => !known.has(b.id));
    if (fresh.length === 0) return;

    fresh.slice(0, 3).forEach((badge) => toast.success(`Nouveau succès : ${badge.title}`, { description: "Bravo, continuez ainsi !" }));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setPieces(makePieces());
    const timer = setTimeout(() => setPieces([]), 3600);
    return () => clearTimeout(timer);
  }, [earned]);

  if (pieces.length === 0) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="confetti"
          style={{
            left: `${piece.left}%`,
            background: piece.color,
            borderRadius: piece.round ? "9999px" : "2px",
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            "--confetti-rotate": `${piece.rotate}deg`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
