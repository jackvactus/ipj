import {
  Award, BookOpen, Clock, Flag, Flame, Layers, Lock, PenLine, Rocket, Star, Target, type LucideIcon,
} from "lucide-react";
import type { BadgeIcon, BadgeState } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const ICONS: Record<BadgeIcon, LucideIcon> = {
  book: BookOpen, flag: Flag, flame: Flame, clock: Clock, target: Target, star: Star, pen: PenLine, award: Award, layers: Layers, rocket: Rocket,
};

/** Médaille d'un succès : colorée s'il est obtenu, verrouillée sinon. */
export function BadgeMedal({ badge, size = "md" }: { badge: BadgeState; size?: "sm" | "md" }) {
  const Icon = ICONS[badge.icon];
  const box = size === "sm" ? "h-11 w-11 rounded-xl" : "h-14 w-14 rounded-2xl";
  const glyph = size === "sm" ? "h-5 w-5" : "h-7 w-7";
  return (
    <span className={cn("relative grid shrink-0 place-items-center", box, badge.earned ? "badge-earned text-white" : "bg-muted text-muted-foreground")}>
      <Icon aria-hidden className={glyph} />
      {!badge.earned && (
        <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border bg-card text-muted-foreground">
          <Lock aria-hidden className="h-2.5 w-2.5" />
        </span>
      )}
    </span>
  );
}
