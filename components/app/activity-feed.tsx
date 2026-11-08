import { Award, BookCheck, BookOpen, ClipboardCheck, PenLine, type LucideIcon } from "lucide-react";
import { ACTIVITY_LABELS, formatRelative, formatScore } from "@/lib/format";
import type { Activity, ActivityType, StaffActivity } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ActivityType, { icon: LucideIcon; tone: string }> = {
  "lesson.started": { icon: BookOpen, tone: "bg-accent text-accent-foreground" },
  "lesson.completed": { icon: BookCheck, tone: "bg-success/15 text-success" },
  "exercise.completed": { icon: PenLine, tone: "bg-accent text-accent-foreground" },
  "attempt.submitted": { icon: ClipboardCheck, tone: "bg-highlight/15 text-highlight" },
  "certificate.issued": { icon: Award, tone: "bg-warning/15 text-warning" },
};

/** Fil des dernières activités, de l'étudiant ou de ceux que l'on suit. */
export function ActivityFeed({ items, empty }: { items: (Activity | StaffActivity)[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const { icon: Icon, tone } = ICONS[item.type] ?? ICONS["lesson.started"];
        const student = "student" in item ? item.student : null;
        const score = item.type === "attempt.submitted" && item.details?.score !== undefined ? ` · ${formatScore(item.details.score)}` : "";
        return (
          <li key={item.id} className="flex items-start gap-3">
            <span className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg", tone)}><Icon aria-hidden className="h-4 w-4" /></span>
            <span className="min-w-0">
              <span className="block font-bold leading-snug">{item.label}</span>
              <span className="block text-sm text-muted-foreground">
                {student ? `${student} · ` : ""}{ACTIVITY_LABELS[item.type]}{score} · {formatRelative(item.created_at)}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
