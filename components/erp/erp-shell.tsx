"use client";

import {
  Bell, BookMarked, Building2, Bus, CalendarClock, ChevronDown, ChevronsUpDown, ClipboardCheck, Coins, FileBadge, Gauge, GraduationCap, HandCoins,
  HeartPulse, Home, Landmark, LayoutDashboard, LogOut, Megaphone, Menu, Moon, NotebookPen, Package, PartyPopper, PlugZap, School, Search, Settings,
  ShieldCheck, Sun, Trophy, UserCog, Users, Utensils, BedDouble, Wifi, WifiOff, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Kente } from "@/components/erp/kente";
import { Logo } from "@/components/erp/logo";
import { CommandPalette, type SearchEntry } from "@/components/student/command-palette";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { setEstablishment } from "@/lib/actions/erp";
import { signOut } from "@/lib/actions/auth";
import type { ErpIcon } from "@/lib/erp/modules";
import { initials } from "@/lib/erp/format";
import { cn } from "@/lib/utils";

const ICONS: Record<ErpIcon, LucideIcon> = {
  dashboard: LayoutDashboard, admissions: ClipboardCheck, students: GraduationCap, pedagogy: NotebookPen, timetable: CalendarClock, attendance: ClipboardCheck,
  grades: Trophy, finance: Coins, hr: Users, payroll: HandCoins, discipline: ShieldCheck, health: HeartPulse, library: BookMarked, transport: Bus,
  boarding: BedDouble, canteen: Utensils, inventory: Package, communication: Megaphone, documents: FileBadge, events: PartyPopper, alumni: Landmark,
  security: ShieldCheck, analytics: Gauge, integrations: PlugZap, settings: Settings, family: Home, teacher: School, platform: Building2,
};

export type ShellLink = { href: string; label: string; exact?: boolean };
export type ShellGroup = { title: string; icon: ErpIcon; links: ShellLink[]; section: string };
export type ShellNotice = { id: string; title: string; text: string; href?: string };

const active = (pathname: string, link: ShellLink) => (link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`));

function Sidebar({ groups, establishments, current, user, onNavigate }: {
  groups: ShellGroup[]; establishments: { id: string; name: string; code: string; city: string | null }[]; current: { id: string; name: string; code: string; year: string | null };
  user: { name: string; role: string }; onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const best = useMemo(() => groups.flatMap((g) => g.links).filter((l) => active(pathname, l)).sort((a, b) => b.href.length - a.href.length)[0]?.href, [groups, pathname]);
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((g) => [g.title, g.links.some((l) => l.href === best)])));
  useEffect(() => {
    const owner = groups.find((g) => g.links.some((l) => l.href === best));
    if (owner) setOpen((o) => ({ ...o, [owner.title]: true }));
  }, [best, groups]);
  let section = "";

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-3 pt-5">
        <Link href="/erp" onClick={onNavigate} className="block text-[17px]"><Logo /></Link>
      </div>
      <div className="px-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={establishments.length < 2}>
            <button type="button" className="flex w-full items-center gap-3 rounded-lg border bg-background px-3 py-2 text-left transition-colors hover:border-primary/40 disabled:cursor-default">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ink text-[11px] font-bold tracking-wide text-ink-foreground">{current.code.slice(0, 4)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold leading-tight">{current.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{current.year ? `Année ${current.year}` : "Aucune année en cours"}</span>
              </span>
              {establishments.length > 1 && <ChevronsUpDown aria-hidden className={cn("h-4 w-4 text-muted-foreground", pending && "animate-pulse")} />}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>Changer d’établissement</DropdownMenuLabel>
            {establishments.map((e) => (
              <DropdownMenuItem key={e.id} onSelect={() => start(async () => { await setEstablishment(e.id); router.refresh(); })}>
                <span className="truncate">{e.name}</span>{e.city && <span className="ml-auto text-xs text-muted-foreground">{e.city}</span>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <nav aria-label="Menu principal" className="mt-3 flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((g) => {
          const Icon = ICONS[g.icon];
          const header = g.section !== section ? (section = g.section) : null;
          const single = g.links.length === 1;
          const isOpen = open[g.title];
          return (
            <div key={g.title}>
              {header && <p className="mb-1 mt-4 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground first:mt-0">{header}</p>}
              {single ? (
                <Link href={g.links[0].href} onClick={onNavigate} aria-current={best === g.links[0].href ? "page" : undefined}
                  className={cn("group relative flex items-center gap-3 rounded-md px-3 py-2 text-[0.94rem] font-medium transition-colors", best === g.links[0].href ? "bg-accent font-bold text-accent-foreground" : "text-foreground/80 hover:bg-muted hover:text-foreground")}>
                  {best === g.links[0].href && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-highlight" />}
                  <Icon aria-hidden className="h-[18px] w-[18px] shrink-0 opacity-80" /> {g.title}
                </Link>
              ) : (
                <>
                  <button type="button" onClick={() => setOpen((o) => ({ ...o, [g.title]: !o[g.title] }))} aria-expanded={isOpen}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-[0.94rem] font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground">
                    <Icon aria-hidden className="h-[18px] w-[18px] shrink-0 opacity-80" />
                    <span className="flex-1 truncate">{g.title}</span>
                    <ChevronDown aria-hidden className={cn("h-4 w-4 opacity-50 transition-transform", isOpen && "rotate-180")} />
                  </button>
                  <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                    <ul className="ml-[1.35rem] overflow-hidden border-l pl-3">
                      {g.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} onClick={onNavigate} tabIndex={isOpen ? undefined : -1} aria-current={best === l.href ? "page" : undefined}
                            className={cn("relative block truncate rounded-md px-2.5 py-1.5 text-sm transition-colors", best === l.href ? "bg-accent font-bold text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                            {best === l.href && <span aria-hidden className="absolute -left-[13.5px] inset-y-1.5 w-[3px] rounded-full bg-highlight" />}
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </nav>
      <div className="border-t p-3">
        <div className="flex items-center gap-3 rounded-lg border bg-background p-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{initials(user.name)}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold leading-tight">{user.name}</span>
            <span className="block truncate font-mono text-[11px] text-muted-foreground">{user.role}</span>
          </span>
        </div>
        <p className="mt-2 px-1 text-[11px] text-muted-foreground">GNOSIS · INOV AFRIK · Lomé</p>
      </div>
      <Kente seed={current.code} height={6} />
    </div>
  );
}

function Online() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  return (
    <span className={cn("hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold xl:inline-flex", online ? "border-success/30 bg-success/10 text-success" : "border-destructive/30 bg-destructive/10 text-destructive")}>
      {online ? <Wifi aria-hidden className="h-3.5 w-3.5" /> : <WifiOff aria-hidden className="h-3.5 w-3.5" />} {online ? "En ligne" : "Hors connexion"}
    </span>
  );
}

function ThemeButton() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return (
    <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Thème clair" : "Thème sombre"}>
      {dark ? <Sun aria-hidden className="h-4 w-4" /> : <Moon aria-hidden className="h-4 w-4" />}
    </Button>
  );
}

export function ErpShell({ groups, establishments, current, user, search, notices, support, children }: {
  groups: ShellGroup[]; establishments: { id: string; name: string; code: string; city: string | null }[];
  current: { id: string; name: string; code: string; year: string | null; currency: string; demo: boolean; trial: string | null };
  user: { name: string; role: string; email: string }; search: SearchEntry[]; notices: ShellNotice[];
  support: { by: string; reason: string; ends_at: string } | null; children: React.ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const pathname = usePathname();
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearching((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const title = useMemo(() => groups.flatMap((g) => g.links.map((l) => ({ ...l, group: g.title }))).filter((l) => active(pathname, l)).sort((a, b) => b.href.length - a.href.length)[0], [groups, pathname]);
  const sidebar = <Sidebar groups={groups} establishments={establishments} current={current} user={user} onNavigate={() => setMenu(false)} />;

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r bg-card lg:block">{sidebar}</aside>
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-80 max-w-[88vw] p-0"><SheetTitle className="sr-only">Menu</SheetTitle>{sidebar}</SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-col">
        {support && (
          <div className="bg-highlight px-4 py-2 text-center text-sm font-bold text-highlight-foreground">
            Assistance INOV AFRIK en cours ({support.by}) : {support.reason}. Fin prévue {new Date(support.ends_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.
          </div>
        )}
        {current.demo && !support && (
          <div className="border-b bg-ink px-4 py-1.5 text-center text-xs font-medium text-ink-foreground/85">
            Établissement de démonstration : personnes et chiffres fictifs. Les messages ne partent pas.
          </div>
        )}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-lg sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMenu(true)} aria-label="Ouvrir le menu"><Menu className="h-5 w-5" /></Button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-bold leading-tight [font-stretch:110%]">{title?.label ?? "Tableau de bord"}</p>
            <p className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{title && title.group !== title.label ? title.group : current.name}</p>
          </div>
          <button type="button" onClick={() => setSearching(true)} className="hidden h-9 w-64 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 md:flex">
            <Search aria-hidden className="h-4 w-4" /> Rechercher… <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-[10px]">Ctrl K</kbd>
          </button>
          <Button variant="ghost" size="icon" className="h-9 w-9 md:hidden" onClick={() => setSearching(true)} aria-label="Rechercher"><Search className="h-4 w-4" /></Button>
          <span className="hidden h-9 items-center rounded-md border bg-card px-3 font-mono text-xs font-bold sm:inline-flex" title="Devise de l'établissement">{current.currency} · FCFA</span>
          <Online />
          <ThemeButton />
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" className="relative h-9 w-9" aria-label={`Notifications (${notices.length})`}>
                <Bell aria-hidden className="h-4 w-4" />
                {notices.length > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{notices.length > 99 ? "99+" : notices.length}</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <p className="border-b px-4 py-3 text-sm font-bold">À traiter</p>
              {notices.length === 0 ? <p className="px-4 py-6 text-center text-sm text-muted-foreground">Rien en attente.</p> : (
                <ul className="max-h-96 overflow-y-auto">
                  {notices.map((n) => (
                    <li key={n.id} className="border-b last:border-0">
                      <Link href={n.href ?? "/erp"} className="block px-4 py-3 transition-colors hover:bg-muted">
                        <span className="block text-sm font-bold">{n.title}</span><span className="block text-xs text-muted-foreground">{n.text}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </PopoverContent>
          </Popover>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-9 gap-2 px-2.5" aria-label="Compte">
                <UserCog aria-hidden className="h-4 w-4" /><span className="hidden xl:inline">Compte</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="font-normal"><span className="block font-bold">{user.name}</span><span className="block truncate text-xs text-muted-foreground">{user.email}</span></DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild><Link href="/profil">Mon profil</Link></DropdownMenuItem>
              <DropdownMenuItem asChild><Link href="/demarrage">Rejoindre ou créer une école</Link></DropdownMenuItem>
              <DropdownMenuSeparator />
              <form action={signOut}><button type="submit" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"><LogOut aria-hidden className="h-4 w-4" /> Déconnexion</button></form>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        {current.trial && new Date(current.trial).getTime() - Date.now() < 1000 * 60 * 60 * 24 * 31 && !current.demo && (
          <p className="border-b bg-accent px-4 py-2 text-center text-sm text-accent-foreground">
            Période d’essai jusqu’au {new Date(current.trial).toLocaleDateString("fr-FR")}. Pour continuer ensuite, contactez INOV AFRIK.
          </p>
        )}
        <main id="contenu" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
      </div>
      <CommandPalette open={searching} onOpenChange={setSearching} entries={search} />
    </div>
  );
}
