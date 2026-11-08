import { Badge } from "@/components/ui/badge";
import { DIFFICULTY_LABELS } from "@/lib/format";
import type { Difficulty } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONES: Record<Difficulty, string> = {
  facile: "border-success/40 bg-success/10 text-success",
  moyen: "border-warning/40 bg-warning/10 text-warning",
  difficile: "border-destructive/40 bg-destructive/10 text-destructive",
};

export function DifficultyBadge({ level, className }: { level: Difficulty; className?: string }) {
  return <Badge variant="outline" className={cn(TONES[level], className)}>{DIFFICULTY_LABELS[level]}</Badge>;
}
