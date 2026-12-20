"use client";

import * as React from "react";
import { THEME_COLORS } from "@/lib/pwa";
import { ThemeProvider as NextThemesProvider, useTheme, type ThemeProviderProps } from "next-themes";

function ThemeColor() {
  const { resolvedTheme } = useTheme();
  React.useEffect(() => {
    if (!resolvedTheme) return;
    const color = resolvedTheme === "dark" ? THEME_COLORS.dark : THEME_COLORS.light;
    const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    if (metas.length === 0) {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
      meta.content = color;
    } else metas.forEach((m) => { m.content = color; m.removeAttribute("media"); });
  }, [resolvedTheme]);
  return null;
}

/** Thème clair ou sombre : celui de l'appareil par défaut, puis le choix de la personne. */
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange {...props}>
      <ThemeColor />
      {children}
    </NextThemesProvider>
  );
}
