"use client";

import { LayoutDashboard, Menu, Search, UserCog } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AppearanceBootstrap, useNavLayout } from "@/components/erp/appearance-controls";
import { Kente } from "@/components/erp/kente";
import { LogoMark, LogoWord } from "@/components/erp/logo";
import { MegaNav } from "@/components/erp/navbar/mega-menu";
import { ErpSidebar } from "@/components/erp/navbar/sidebar";
import { locate, quickActionsFor, sectionsOf, typing, useNavMemory, type ShellGroup, type ShellNotice } from "@/components/erp/navbar/model";
import {
  BackToTop, Breadcrumbs, EstablishmentSwitcher, FavoritesMenu, FullscreenButton, LiveClock, MobileMenu, NotificationsMenu, QuickCreate, RecentMenu,
  RefreshButton, RouteProgress, ScrollProgress, ShortcutsDialog, SyncStatus, ToolButton, UserMenu, useFullscreen, type Establishment,
} from "@/components/erp/navbar/tools";
import { CommandPalette, type SearchEntry } from "@/components/student/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { readPreferences, setAppearance } from "@/lib/appearance";
import { cn } from "@/lib/utils";

export type { ShellGroup, ShellLink, ShellNotice } from "@/components/erp/navbar/model";

/** Barre basse sur téléphone : l'accueil, la recherche, le menu et le compte à portée de pouce. */
function MobileDock({ home, onSearch, onMenu, notices }: { home: string; onSearch: () => void; onMenu: () => void; notices: number }) {
  const pathname = usePathname();
  const item = "relative flex flex-1 flex-col items-center gap-1 pb-1.5 pt-2 text-[0.68rem] font-bold transition-colors";
  const atHome = pathname === home;
  const atProfile = pathname === "/profil";
  return (
    <nav aria-label="Navigation rapide" className="safe-area-bottom no-print fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-md items-stretch px-2">
        <Link href={home} aria-current={atHome ? "page" : undefined} className={cn(item, atHome ? "text-primary" : "text-muted-foreground")}>
          {atHome && <span aria-hidden className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-highlight" />}
          <LayoutDashboard aria-hidden className="h-5 w-5" /> Accueil
        </Link>
        <button type="button" onClick={onSearch} className={cn(item, "text-muted-foreground")}><Search aria-hidden className="h-5 w-5" /> Rechercher</button>
        <button type="button" onClick={onMenu} className={cn(item, "text-muted-foreground")}>
          <span className="relative"><Menu aria-hidden className="h-5 w-5" />{notices > 0 && <span aria-hidden className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-background" />}</span>
          Menu
        </button>
        <Link href="/profil" aria-current={atProfile ? "page" : undefined} className={cn(item, atProfile ? "text-primary" : "text-muted-foreground")}><UserCog aria-hidden className="h-5 w-5" /> Compte</Link>
      </div>
    </nav>
  );
}

export function ErpShell({ groups, establishments, current, user, search, notices, support, children }: {
  groups: ShellGroup[]; establishments: Establishment[];
  current: { id: string; name: string; code: string; year: string | null; currency: string; demo: boolean; trial: string | null };
  user: { name: string; role: string; email: string }; search: SearchEntry[]; notices: ShellNotice[];
  support: { by: string; reason: string; ends_at: string } | null; children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { toggle: toggleFullscreen } = useFullscreen();
  const memory = useNavMemory(current.id);
  const nav = useNavLayout();
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [help, setHelp] = useState(false);
  const [creating, setCreating] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [syncedAt, setSyncedAt] = useState(() => Date.now());
  const [scrolled, setScrolled] = useState(false);
  const header = useRef<HTMLElement>(null);
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const { direct, sections } = useMemo(() => sectionsOf(groups), [groups]);
  const hrefs = useMemo(() => new Set(groups.flatMap((g) => g.links.map((l) => l.href))), [groups]);
  const quick = useMemo(() => quickActionsFor(hrefs), [hrefs]);
  const here = useMemo(() => locate(groups, pathname), [groups, pathname]);
  const home = groups[0]?.links[0]?.href ?? "/erp";

  // Palette de recherche enrichie : favoris, récents et actions avant les écrans.
  const entries = useMemo<SearchEntry[]>(() => {
    const seen = new Set<string>();
    const add = (list: SearchEntry[]) => list.filter((e) => !seen.has(e.href) && seen.add(e.href));
    return [
      ...add(memory.fav.map((f) => ({ label: `★ ${f.label}`, hint: `Favori · ${f.hint}`, href: f.href, kind: "page" as const }))),
      ...add(quick.map((a) => ({ label: a.label, hint: `Action rapide · ${a.keywords}`, href: a.href, kind: "module" as const }))),
      ...add(memory.recent.slice(0, 5).map((r) => ({ label: r.label, hint: `Récent · ${r.hint}`, href: r.href, kind: "page" as const }))),
      ...add(search),
    ];
  }, [memory.fav, memory.recent, quick, search]);

  // Chaque changement d'écran ferme les menus, note la page dans les récents et date la synchronisation.
  const { visit } = memory;
  useEffect(() => {
    setMenu(false);
    setSyncedAt(Date.now());
    if (here && pathname === here.link.href) visit({ href: here.link.href, label: here.link.label, hint: here.group.title });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hauteur réelle de la barre, exposée aux éléments collants des écrans (--erp-header).
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--erp-header", `${el.getBoundingClientRect().height}px`));
    ro.observe(el);
    // Hystérésis : la barre se resserre après 48 px et ne revient qu'en haut de page, sans clignoter.
    const onScroll = () => setScrolled((was) => (was ? window.scrollY > 4 : window.scrollY > 48));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener("scroll", onScroll); document.documentElement.style.removeProperty("--erp-header"); };
  }, []);

  const go = useCallback((href: string) => { if (hrefs.has(href) || href === home) router.push(href); else toast.info("Cet écran n’est pas ouvert à votre rôle."); }, [hrefs, home, router]);

  // Raccourcis clavier : Ctrl+K, /, ?, N, séquences « G puis lettre », Alt+chiffre, Maj+F, Maj+D.
  useEffect(() => {
    let pending = false;
    let timer: ReturnType<typeof setTimeout>;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearching((v) => !v); return; }
      if (typing(e.target) || e.ctrlKey || e.metaKey) return;
      if (e.altKey && /^Digit[1-9]$/.test(e.code)) { const f = memory.fav[Number(e.code.slice(5)) - 1]; if (f) { e.preventDefault(); router.push(f.href); } return; }
      if (e.altKey) return;
      const k = e.key;
      if (pending) {
        pending = false;
        clearTimeout(timer);
        const map: Record<string, () => void> = {
          d: () => go(home), p: () => go("/erp/parametres"), c: () => go("/erp/parametres/comptes"), s: () => go("/erp/parametres/sauvegardes"),
          a: () => go("/erp/parametres/apparence"), f: () => setFavOpen(true), n: () => setBellOpen(true), m: () => go("/erp/mediatheque"),
          b: () => { const side = readPreferences().nav === "top"; setAppearance({ nav: side ? "side" : "top" }); toast.success(side ? "Menu placé sur le côté." : "Menu placé en haut."); },
          r: () => { router.refresh(); setSyncedAt(Date.now()); toast.success("Données actualisées."); },
        };
        const action = map[k.toLowerCase()];
        if (action) { e.preventDefault(); action(); }
        return;
      }
      if (k === "/") { e.preventDefault(); setSearching(true); }
      else if (k === "?") { e.preventDefault(); setHelp(true); }
      else if (k === "g" || k === "G") { pending = true; timer = setTimeout(() => (pending = false), 1200); }
      else if (k === "n" || k === "N") { if (quick.length) { e.preventDefault(); setCreating(true); } }
      else if (k === "[") { const n = readPreferences().nav; if (n !== "top") { e.preventDefault(); setAppearance({ nav: n === "rail" ? "side" : "rail" }); } }
      else if (k === "F" && e.shiftKey) { e.preventDefault(); toggleFullscreen(); }
      else if (k === "D" && e.shiftKey) { e.preventDefault(); setTheme(resolvedTheme === "dark" ? "light" : "dark"); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(timer); };
  }, [go, home, memory.fav, quick.length, resolvedTheme, router, setTheme, toggleFullscreen]);

  const unseen = notices.filter((n) => !memory.seen.includes(`${n.id}:${n.text}`)).length;
  const trialSoon = current.trial && new Date(current.trial).getTime() - Date.now() < 1000 * 60 * 60 * 24 * 31 && !current.demo;
  const firstName = user.name.trim().split(/\s+/)[0] || "et bienvenue";

  return (
    <TooltipProvider delayDuration={250}>
      <div className="min-h-dvh bg-background">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:font-bold focus:text-primary-foreground">Aller au contenu</a>
        <AppearanceBootstrap />
        <RouteProgress />

        {support && (
          <div className="bg-highlight px-4 py-2 text-center text-sm font-bold text-highlight-foreground">
            Assistance technique en cours ({support.by}) : {support.reason}. Fin prévue {new Date(support.ends_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.
          </div>
        )}
        {current.demo && !support && (
          <div className="border-b bg-ink px-4 py-1.5 text-center text-xs font-medium text-ink-foreground/85">Établissement de démonstration : personnes et chiffres fictifs. Les messages ne partent pas.</div>
        )}

        <header ref={header} data-scrolled={scrolled || undefined}
          className={cn("erp-navbar safe-area-top no-print sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl transition-shadow duration-300", scrolled && "bg-background/95 shadow-[0_10px_34px_-14px_hsl(var(--foreground)/0.3)]")}>
          {/* Ligne 1 : identité, recherche, outils */}
          <div className={cn("mx-auto flex max-w-[1600px] items-center gap-2 px-3 transition-[height] duration-300 ease-out sm:gap-2.5 sm:px-5 lg:px-8", scrolled ? "h-14" : "h-16 lg:h-[4.5rem]")}>
            <button type="button" onClick={() => setMenu(true)} aria-label="Ouvrir le menu" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"><Menu className="h-5 w-5" /></button>
            {/* Symbole et mot à hauteurs fixes, centrés sur la même ligne : le logo ne flotte plus. */}
            <Link href={home} aria-label="IPJ, tableau de bord" className="group flex shrink-0 items-center gap-2.5 rounded-xl py-1 pr-1 transition-transform duration-300 hover:scale-[1.02]">
              <LogoMark className={cn("w-auto shrink-0 transition-[height] duration-300", scrolled ? "h-9" : "h-10 lg:h-11")} />
              <LogoWord className={cn("hidden w-auto transition-[height] duration-300 sm:block", scrolled ? "h-[0.95rem]" : "h-[1.05rem] lg:h-[1.15rem]")} />
            </Link>
            <span aria-hidden className="mx-1.5 hidden h-8 w-px bg-border md:block" />
            <div className="hidden shrink-0 md:block"><EstablishmentSwitcher establishments={establishments} current={current} /></div>

            <button type="button" onClick={() => setSearching(true)}
              className="group mx-auto hidden h-11 min-w-0 max-w-xl flex-1 items-center gap-3 rounded-2xl border bg-muted/50 px-4 text-[0.95rem] text-muted-foreground shadow-inner transition-all duration-200 hover:border-primary/40 hover:bg-background hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 md:flex">
              <Search aria-hidden className="h-5 w-5 transition-all duration-300 group-hover:scale-110 group-hover:text-primary" /><span className="truncate">Rechercher un écran, une action, un étudiant…</span>
              <kbd className="ml-auto shrink-0 rounded-md border bg-background px-2 py-0.5 font-mono text-[11px] shadow-sm">Ctrl K</kbd>
            </button>
            <span className="flex-1 md:hidden" />

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              <ToolButton label="Rechercher" shortcut="/" className="md:hidden" onClick={() => setSearching(true)}><Search /></ToolButton>
              <SyncStatus syncedAt={syncedAt} />
              <LiveClock />
              <span className="hidden h-9 items-center rounded-full border px-3 font-mono text-xs font-bold text-muted-foreground 2xl:inline-flex" title="Devise de l’établissement">{current.currency}</span>
              <span className="hidden sm:contents"><RefreshButton onRefreshed={() => setSyncedAt(Date.now())} /></span>
              <FullscreenButton />
              <ThemeToggle className="hidden h-10 w-10 rounded-xl text-muted-foreground transition-all hover:-translate-y-px md:inline-flex" />
              {desktop && nav !== "top" && <span className="hidden lg:contents"><QuickCreate actions={quick} open={creating} onOpenChange={setCreating} /></span>}
              <NotificationsMenu notices={notices} seen={memory.seen} markSeen={memory.markSeen} open={bellOpen} onOpenChange={setBellOpen} />
              <span aria-hidden className="mx-1 hidden h-8 w-px bg-border sm:block" />
              <UserMenu user={user} onShortcuts={() => setHelp(true)} canAppearance={hrefs.has("/erp/parametres/apparence")} />
            </div>
          </div>

          {/* Ligne 2 : sections et raccourcis personnels (grand écran) */}
          <div className="erp-row2 hidden border-t border-border/60 lg:block">
            <div className={cn("mx-auto flex max-w-[1600px] items-center gap-3 px-5 transition-[height] xl:px-8 duration-300 ease-out", scrolled ? "h-12" : "h-14")}>
              <MegaNav direct={direct} sections={sections} activeHref={here?.link.href} activeSection={here?.group.section || undefined} hrefs={hrefs}
                isFavorite={memory.isFavorite} toggleFavorite={memory.toggleFavorite} />
              <div className="flex shrink-0 items-center gap-2">
                <FavoritesMenu fav={memory.fav} moveFavorite={memory.moveFavorite} toggleFavorite={memory.toggleFavorite} open={favOpen} onOpenChange={setFavOpen} />
                <RecentMenu recent={memory.recent} clear={memory.clearRecent} />
                {desktop && nav === "top" && <QuickCreate actions={quick} open={creating} onOpenChange={setCreating} />}
              </div>
            </div>
          </div>
          <ScrollProgress />
        </header>
        <Kente seed={current.code} height={3} className="no-print opacity-80" />

        {trialSoon && (
          <p className="border-b bg-accent px-4 py-2 text-center text-sm text-accent-foreground">
            Période d’essai jusqu’au {new Date(current.trial!).toLocaleDateString("fr-FR")}. Pour continuer ensuite, contactez l’administrateur de la plateforme.
          </p>
        )}

        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetContent side="left" className="flex w-[22rem] max-w-[90vw] flex-col p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <div className="border-b p-3"><EstablishmentSwitcher establishments={establishments} current={current} /></div>
            <div className="min-h-0 flex-1">
              <MobileMenu groups={groups} fav={memory.fav} recent={memory.recent} onNavigate={() => setMenu(false)} onSearch={() => { setMenu(false); setSearching(true); }} />
            </div>
          </SheetContent>
        </Sheet>

        <div className="erp-frame lg:flex">
        <ErpSidebar layout={nav} direct={direct} sections={sections} activeHref={here?.link.href} fav={memory.fav} recent={memory.recent} />
        <main id="contenu" tabIndex={-1} className="min-w-0 flex-1 px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 outline-none sm:px-6 sm:pt-5 lg:px-8 lg:pb-10">
          <div className="erp-content mx-auto max-w-[1400px] transition-[max-width] duration-300">
            <Breadcrumbs home={home} here={here} groups={groups} firstName={firstName} isFavorite={memory.isFavorite} toggleFavorite={memory.toggleFavorite} />
            {children}
          </div>
        </main>
        </div>

        <MobileDock home={home} onSearch={() => setSearching(true)} onMenu={() => setMenu(true)} notices={unseen} />
        {/* Une seule instance du menu « Nouveau » : dans la barre sur grand écran, en bouton flottant sinon. */}
        {desktop === false && <QuickCreate actions={quick} open={creating} onOpenChange={setCreating} fab />}
        <BackToTop />
        <ShortcutsDialog open={help} onOpenChange={setHelp} />
        <CommandPalette open={searching} onOpenChange={setSearching} entries={entries} />
      </div>
    </TooltipProvider>
  );
}
