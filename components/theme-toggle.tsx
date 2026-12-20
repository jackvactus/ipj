"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Le thème n'est connu qu'après le chargement : avant, l'icône suit la classe .dark et le libellé reste neutre. */
export function useThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";
  return {
    mounted,
    isDark,
    label: !mounted ? "Changer de thème" : isDark ? "Passer en mode clair" : "Passer en mode sombre",
    toggle: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
  };
}

export function ThemeToggle({ variant = "ghost", className }: { variant?: "ghost" | "outline"; className?: string }) {
  const { label, toggle } = useThemeSwitch();
  return (
    <Button variant={variant} size="icon" onClick={toggle} aria-label={label} title={label} className={cn(className)}>
      <Sun aria-hidden className="hidden h-[18px] w-[18px] dark:block" />
      <Moon aria-hidden className="h-[18px] w-[18px] dark:hidden" />
    </Button>
  );
}

/** Même bascule, sous forme d'entrée de menu. */
export function ThemeMenuItem({ className }: { className?: string }) {
  const { label, toggle } = useThemeSwitch();
  return (
    <button type="button" onClick={toggle} className={cn("flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground", className)}>
      <Sun aria-hidden className="hidden h-4 w-4 dark:block" />
      <Moon aria-hidden className="h-4 w-4 dark:hidden" />
      {label}
    </button>
  );
}
