"use client";

import { ArrowLeft, ListTree } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/** Cadre de lecture : sommaire fixe sur grand écran, tiroir sur téléphone. */
export function ReaderShell({
  sidebar, percent, children,
}: { sidebar: React.ReactNode; percent: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [scroll, setScroll] = useState(0);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScroll(max > 0 ? Math.min(100, (100 * window.scrollY) / max) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);

  return (
    <div className="reader-grid min-h-dvh lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]">
      <div aria-hidden className="app-backdrop no-print" />
      <aside className="reader-aside no-scrollbar sticky top-0 hidden h-dvh overflow-y-auto border-r bg-card lg:block">{sidebar}</aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-1">
              <Button asChild variant="ghost" size="sm">
                <Link href="/etudiant/cours">
                  <ArrowLeft aria-hidden className="mr-1 h-4 w-4" /> Mes cours
                </Link>
              </Button>
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="lg:hidden">
                    <ListTree aria-hidden className="mr-1 h-4 w-4" /> Sommaire
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="no-scrollbar w-[21rem] max-w-[90vw] overflow-y-auto p-0">
                  <SheetTitle className="sr-only">Sommaire de la formation</SheetTitle>
                  {sidebar}
                </SheetContent>
              </Sheet>
            </div>
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap text-sm font-bold text-muted-foreground">
                {percent} %<span className="hidden sm:inline"> terminé</span>
              </span>
              <ThemeToggle />
            </div>
          </div>
          <div className="h-1 bg-muted" aria-hidden>
            <div className="h-full bg-gradient-to-r from-primary to-highlight transition-[width] duration-150" style={{ width: `${scroll}%` }} />
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
