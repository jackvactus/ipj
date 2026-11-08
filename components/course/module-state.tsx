import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATES = {
  done: { label: "Terminé", className: "bg-success text-success-foreground hover:bg-success" },
  started: { label: "En cours", className: "bg-highlight text-highlight-foreground hover:bg-highlight" },
  todo: { label: "Non commencé", className: "bg-secondary text-secondary-foreground hover:bg-secondary" },
} as const;

export function ModuleStateBadge({ state, className }: { state: keyof typeof STATES; className?: string }) {
  return <Badge className={cn(STATES[state].className, className)}>{STATES[state].label}</Badge>;
}
