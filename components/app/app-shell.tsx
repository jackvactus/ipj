"use client";

import { BookOpen, Flame, Home, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Play, Search, Trophy, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnnouncementStrip, type ShellAnnouncement } from "@/components/app/announcement-strip";
import { isActive, SidebarBody, type NavGroup, type NavItem, type SidebarProgress } from "@/components/app/sidebar";
import { UserAvatar } from "@/components/app/user-avatar";
import { Celebration } from "@/components/student/celebration";
import { CommandPalette, type SearchEntry } from "@/components/student/command-palette";
import { Notifications } from "@/components/student/notifications";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { signOut } from "@/lib/actions/auth";
import type { StudentNotice } from "@/lib/student";
import { cn } from "@/lib/utils";

export type { NavGroup, NavItem };

export type StudentShell = SidebarProgress & {
  streak: { current: number; activeToday: boolean };
  earned: { id: string; title: string }[];
};

/** Barre basse des étudiants sur téléphone : l'essentiel à portée de pouce. */
function MobileDock({ student, onMenu }: { student: StudentShell; onMenu: () => void }) {
  const pathname = usePathname();
  const items: { href: string; label: string; icon: LucideIcon; exact?: boolean }[] = [
    { href: "/etudiant", label: "Accueil", icon: Home, exact: true },
    { href: "/etudiant/cours", label: "Cours", icon: BookOpen },
  ];
  const after: typeof items = [{ href: "/etudiant/succes", label: "Succès", icon: Trophy }];

  const tab = (item: (typeof items)[number]) => {
    const active = isActive(item, pathname);
    return (
      <Link
        key={item.href}
        href={item.href}
        prefetch={false}
        aria-current={active ? "page" : undefined}
        className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.7rem] font-bold transition-colors", active ? "text-primary" : "text-muted-foreground")}
      >
        <item.icon aria-hidden className="h-5 w-5" /> {item.label}
      </Link>
    );
  };

  return (
    <nav aria-label="Navigation rapide" className="no-print fixed inset-x-0 bottom-0 z-30 flex items-end border-t bg-background/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden">
      {items.map(tab)}
      <Link
        href={student.resume?.href ?? "/etudiant/cours"}
        prefetch={false}
        className="flex flex-1 flex-col items-center gap-0.5 pb-2 text-[0.7rem] font-bold text-highlight"
      >
        <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-highlight text-highlight-foreground shadow-warm ring-4 ring-background">
          <Play aria-hidden className="h-5 w-5 fill-current" />
        </span>
        Reprendre
      </Link>
      {after.map(tab)}
      <button type="button" onClick={onMenu} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.7rem] font-bold text-muted-foreground">
        <Menu aria-hidden className="h-5 w-5" /> Menu
      </button>
    </nav>
  );
}

const COOKIE = "ic3-sidebar";

export function AppShell({
  name, email, roleLabel, home, avatar, groups, student, search, notices, announcements, closedAnnouncements, siteNotice, initialCollapsed = false, children,
}: {
  name: string;
  email: string;
  roleLabel: string;
  home: string;
  avatar: string | null;
  groups: NavGroup[];
  student?: StudentShell | null;
  search: SearchEntry[];
  notices: StudentNotice[];
  announcements: ShellAnnouncement[];
  closedAnnouncements: string[];
  siteNotice: string;
  initialCollapsed?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  };

  const title = useMemo(() => {
    const matches = groups.flatMap((g) => g.items).filter((item) => isActive(item, pathname));
    return matches.sort((a, b) => b.href.length - a.href.length)[0]?.label ?? roleLabel;
  }, [groups, pathname, roleLabel]);

  const openSearch = () => setSearching(true);

  return (
    <TooltipProvider delayDuration={150}>
      <div aria-hidden className="app-backdrop no-print" />
      <span aria-hidden className="app-glow no-print -right-44 -top-44 h-[34rem] w-[34rem] bg-primary/15" />
      <span aria-hidden className="app-glow no-print -bottom-56 left-1/3 h-[30rem] w-[30rem] bg-highlight/10 [animation-delay:-11s]" />

      <div
        className={cn(
          "min-h-dvh lg:grid lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out",
          collapsed ? "lg:grid-cols-[5rem_minmax(0,1fr)]" : "lg:grid-cols-[18.5rem_minmax(0,1fr)]",
        )}
      >
        <aside className="sidebar no-print sticky top-0 hidden h-dvh flex-col overflow-hidden text-ink-foreground lg:flex">
          <SidebarBody
            home={home}
            groups={groups}
            progress={student ?? null}
            collapsed={collapsed}
            canSearch={search.length > 0}
            onSearch={openSearch}
          />
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur-lg sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Ouvrir le menu">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="sidebar flex w-80 max-w-[88vw] flex-col overflow-hidden border-0 bg-ink p-0 text-ink-foreground [&>button]:text-ink-foreground">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <SidebarBody
                    home={home}
                    groups={groups}
                    progress={student ?? null}
                    canSearch={search.length > 0}
                    onSearch={() => {
                      setOpen(false);
                      openSearch();
                    }}
                    onNavigate={() => setOpen(false)}
                  />
                </SheetContent>
              </Sheet>
              <Button
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Déplier le menu" : "Replier le menu"}
                aria-expanded={!collapsed}
                title={collapsed ? "Déplier le menu" : "Replier le menu"}
              >
                {collapsed ? <PanelLeftOpen aria-hidden className="h-[18px] w-[18px]" /> : <PanelLeftClose aria-hidden className="h-[18px] w-[18px]" />}
              </Button>
              <p className="truncate font-display font-bold">{title}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={openSearch}
                className="mr-1 hidden items-center gap-2 rounded-xl border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground md:flex lg:hidden"
              >
                <Search aria-hidden className="h-4 w-4" /> Rechercher
              </button>
              <Button variant="ghost" size="icon" className="md:hidden" onClick={openSearch} aria-label="Rechercher">
                <Search aria-hidden className="h-[18px] w-[18px]" />
              </Button>
              {student && (
                <div className="mr-1 hidden items-center gap-1.5 rounded-full bg-highlight/10 px-3 py-1 text-sm font-bold text-highlight sm:flex" title="Jours de suite">
                  <Flame aria-hidden className={cn("h-4 w-4", student.streak.current > 0 && "flame")} />
                  {student.streak.current}<span className="sr-only"> jours de suite</span>
                </div>
              )}
              <Notifications notices={notices} />
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2" aria-label="Menu du compte">
                    <UserAvatar name={name || email} url={avatar} className="h-8 w-8 text-sm" />
                    <span className="hidden max-w-[10rem] truncate sm:block">{name || email}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profil" prefetch={false}><UserRound aria-hidden className="mr-2 h-4 w-4" /> Mon profil</Link>
                  </DropdownMenuItem>
                  <form action={signOut}>
                    <button type="submit" className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm hover:bg-accent">
                      <LogOut aria-hidden className="mr-2 h-4 w-4" /> Se déconnecter
                    </button>
                  </form>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main id="contenu" className={cn("flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9", student && "pb-28 lg:pb-9")}>
            <div className="mx-auto max-w-6xl">
              <AnnouncementStrip announcements={announcements} closed={closedAnnouncements} more={announcements.length > 1} siteNotice={siteNotice} />
              {children}
            </div>
          </main>
        </div>
      </div>

      {student && <MobileDock student={student} onMenu={() => setOpen(true)} />}
      <CommandPalette open={searching} onOpenChange={setSearching} entries={search} />
      {student && <Celebration earned={student.earned} />}
    </TooltipProvider>
  );
}
