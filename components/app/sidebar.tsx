"use client";

import {
  Activity, Award, BarChart3, BookA, BookOpen, ChevronDown, CircleHelp, ClipboardList, Copy, ExternalLink, FileBarChart, FileCheck2, FileQuestion,
  FileText, Gauge, GraduationCap, History, KeyRound, Layers, LayoutDashboard, LayoutGrid, Library, Mail, Megaphone, MessagesSquare, NotebookPen,
  Play, ScrollText, Search, Send, Settings, ShieldCheck, Sparkles, Target, TrendingUp, Trophy, UserRound, Users, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ProgressRing } from "@/components/app/progress-ring";
import { Brand } from "@/components/brand";
import { CircuitLines } from "@/components/circuit-lines";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Level } from "@/lib/gamification";
import type { NavIcon } from "@/lib/student-nav";
import { cn } from "@/lib/utils";

const ICONS: Record<NavIcon, LucideIcon> = {
  award: Award, chart: BarChart3, book: BookOpen, clipboard: ClipboardList, file: FileText, graduation: GraduationCap,
  history: History, dashboard: LayoutDashboard, layers: Layers, library: Library, mail: Mail, report: FileBarChart,
  scroll: ScrollText, settings: Settings, users: Users, trophy: Trophy, activity: Activity, notebook: NotebookPen,
  target: Target, help: CircleHelp, spell: BookA, megaphone: Megaphone, messages: MessagesSquare, shield: ShieldCheck,
  key: KeyRound, question: FileQuestion, quality: FileCheck2, gauge: Gauge, cards: Copy, grid: LayoutGrid, search: Search, teacher: UserRound, send: Send, trend: TrendingUp,
};

export type NavItem = { href: string; label: string; icon: NavIcon; exact?: boolean; badge?: number };
export type NavGroup = { title?: string; items: NavItem[] };

export type SidebarProgress = {
  percent: number;
  completed: number;
  total: number;
  level: Level;
  resume: { title: string; href: string } | null;
};

export const isActive = (item: { href: string; exact?: boolean }, pathname: string) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

/** Une page peut correspondre à plusieurs entrées : la plus précise l'emporte. */
function activeHref(groups: NavGroup[], pathname: string) {
  return groups
    .flatMap((g) => g.items)
    .filter((item) => isActive(item, pathname))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Fait apparaître un fondu en haut ou en bas, uniquement s'il reste du contenu à voir. */
function useScrollFade() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = element;
      element.style.setProperty("--fade-top", scrollTop > 2 ? "28px" : "0px");
      element.style.setProperty("--fade-bottom", scrollTop + clientHeight < scrollHeight - 2 ? "28px" : "0px");
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  return ref;
}

function NavLink({ item, collapsed, active, onNavigate }: { item: NavItem; collapsed: boolean; active: boolean; onNavigate?: () => void }) {
  const Icon = ICONS[item.icon];
  const link = (
    <Link
      href={item.href}
      prefetch={false}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        "group/link relative z-10 flex items-center gap-3 rounded-[0.8rem] px-3 py-2.5 text-[0.95rem] font-bold transition-[color,background-color,transform] duration-200",
        collapsed && "justify-center px-0",
        active ? "text-white" : "text-ink-foreground/70 hover:translate-x-0.5 hover:bg-ink-foreground/[0.07] hover:text-ink-foreground",
      )}
    >
      <Icon aria-hidden className="h-[18px] w-[18px] shrink-0 transition-transform duration-300 group-hover/link:scale-110" />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {!!item.badge && !collapsed && (
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-highlight px-1.5 text-xs text-highlight-foreground">{item.badge}</span>
      )}
      {!!item.badge && collapsed && <span aria-hidden className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-highlight" />}
    </Link>
  );
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>{item.label}</TooltipContent>
    </Tooltip>
  );
}

const SECTIONS_KEY = "ic3-sidebar-sections";

/** Sections repliables : seule celle de la page en cours s'ouvre d'office. */
function useSections(groups: NavGroup[], current: string | undefined) {
  const owner = groups.find((g) => g.items.some((item) => item.href === current))?.title;
  const defaults = useMemo(() => new Set([groups[0]?.title, owner].filter(Boolean) as string[]), [groups, owner]);
  const [open, setOpen] = useState<Set<string>>(defaults);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SECTIONS_KEY) ?? "null");
      if (Array.isArray(saved)) setOpen(new Set([...saved.filter((s) => typeof s === "string"), ...(owner ? [owner] : [])]));
    } catch {
      /* Préférence illisible : on garde l'ouverture par défaut. */
    }
  }, [owner]);

  const toggle = useCallback((title: string) => {
    setOpen((previous) => {
      const next = new Set(previous);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      try {
        localStorage.setItem(SECTIONS_KEY, JSON.stringify([...next]));
      } catch {
        /* Stockage indisponible : le choix vaut pour cette page seulement. */
      }
      return next;
    });
  }, []);

  return { open, toggle };
}

function NavSections({ groups, collapsed, onNavigate }: { groups: NavGroup[]; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const current = activeHref(groups, pathname);
  const { open, toggle } = useSections(groups, current);
  const nav = useRef<HTMLElement>(null);
  const [pill, setPill] = useState({ top: 0, height: 0, visible: false });

  // Le repère suit la page active, et se replace quand une section s'ouvre ou se ferme.
  useIsomorphicLayoutEffect(() => {
    const element = nav.current;
    if (!element) return;
    const place = () => {
      const link = element.querySelector<HTMLElement>('a[aria-current="page"]');
      const folded = link?.closest<HTMLElement>(".fold")?.dataset.open === "false";
      if (!link || folded) {
        setPill((p) => (p.visible ? { ...p, visible: false } : p));
        return;
      }
      const box = element.getBoundingClientRect();
      const target = link.getBoundingClientRect();
      const top = target.top - box.top;
      setPill((p) => (p.top === top && p.height === target.height && p.visible ? p : { top, height: target.height, visible: true }));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    return () => observer.disconnect();
  }, [current, open, collapsed]);

  return (
    <nav ref={nav} aria-label="Navigation de l'espace" className={cn("relative", collapsed ? "space-y-2" : "space-y-3")}>
      <span aria-hidden className="nav-pill" style={{ height: pill.height, transform: `translateY(${pill.top}px)`, opacity: pill.visible ? 1 : 0 }} />
      {groups.map((group, index) => {
        const title = group.title;
        const expanded = collapsed || !title || open.has(title);
        const unread = group.items.reduce((sum, item) => sum + (item.badge ?? 0), 0);
        return (
          <div key={title ?? index}>
            {collapsed && index > 0 && <div aria-hidden className="relative z-10 mx-auto mb-2 h-px w-7 bg-ink-foreground/15" />}
            {title && !collapsed && (
              <button
                type="button"
                onClick={() => toggle(title)}
                aria-expanded={expanded}
                className="relative z-10 mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-ink-foreground/55 transition-colors hover:text-ink-foreground"
              >
                <span className="flex-1 text-left">{title}</span>
                {!expanded && unread > 0 && <span aria-hidden className="h-2 w-2 rounded-full bg-highlight" />}
                <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 transition-transform duration-300", expanded && "rotate-180")} />
              </button>
            )}
            <div className="fold" data-open={expanded}>
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} collapsed={collapsed} active={item.href === current} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function SidebarSearch({ collapsed, onOpen }: { collapsed: boolean; onOpen: () => void }) {
  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onOpen}
            aria-label="Rechercher"
            className="mx-auto grid h-10 w-10 place-items-center rounded-xl text-ink-foreground/70 transition-colors hover:bg-ink-foreground/10 hover:text-ink-foreground"
          >
            <Search aria-hidden className="h-[18px] w-[18px]" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>Rechercher (Ctrl K)</TooltipContent>
      </Tooltip>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-2.5 rounded-xl border border-ink-foreground/15 bg-ink-foreground/[0.05] px-3 py-2.5 text-sm text-ink-foreground/65 transition-colors hover:border-ink-foreground/30 hover:text-ink-foreground"
    >
      <Search aria-hidden className="h-4 w-4 shrink-0" />
      <span className="flex-1 text-left">Rechercher…</span>
      <kbd className="rounded-md border border-ink-foreground/20 px-1.5 text-[0.7rem] font-bold">Ctrl K</kbd>
    </button>
  );
}

/** Avancement et reprise de la leçon, toujours visibles en pied de barre. */
function ProgressFooter({ progress, collapsed, onNavigate }: { progress: SidebarProgress; collapsed: boolean; onNavigate?: () => void }) {
  const { level, percent } = progress;
  const ring = (
    <ProgressRing
      value={percent}
      size={collapsed ? 44 : 50}
      stroke={5}
      label="Progression de la formation"
      className="shrink-0 text-highlight [&>span]:text-[0.72rem] [&>span]:text-ink-foreground"
    />
  );
  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Link href={progress.resume?.href ?? "/etudiant/cours"} prefetch={false} aria-label="Reprendre la formation" className="mx-auto block w-fit">{ring}</Link>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>Reprendre · {percent} %</TooltipContent>
      </Tooltip>
    );
  }
  return (
    <div className="sidebar-card p-3">
      <Link href="/etudiant/succes" prefetch={false} onClick={onNavigate} className="group/level flex items-center gap-3">
        {ring}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-xs font-bold text-highlight"><Sparkles aria-hidden className="h-3 w-3" /> Niveau {level.rank}</span>
          <span className="block truncate font-display font-bold group-hover/level:underline">{level.title}</span>
          <span className="block text-xs text-ink-foreground/60">{progress.completed} / {progress.total} leçons</span>
        </span>
      </Link>
      {progress.resume && (
        <Button asChild variant="warm" size="sm" className="shine mt-3 w-full">
          <Link href={progress.resume.href} prefetch={false} onClick={onNavigate} title={progress.resume.title}>
            <Play aria-hidden className="mr-1.5 h-3.5 w-3.5 fill-current" /> Reprendre
          </Link>
        </Button>
      )}
    </div>
  );
}

function StaffFooter({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const items = [
    { href: "/profil", label: "Mon profil", icon: UserRound, external: false },
    { href: "/", label: "Voir le site public", icon: ExternalLink, external: true },
  ];
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const link = (
          <Link
            href={item.href}
            prefetch={false}
            onClick={onNavigate}
            target={item.external ? "_blank" : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-[0.8rem] px-3 py-2 text-sm font-bold text-ink-foreground/60 transition-colors hover:bg-ink-foreground/[0.07] hover:text-ink-foreground",
              collapsed && "justify-center px-0",
            )}
          >
            <item.icon aria-hidden className="h-4 w-4 shrink-0" />
            {!collapsed && item.label}
          </Link>
        );
        return (
          <li key={item.href}>
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right" sideOffset={10}>{item.label}</TooltipContent>
              </Tooltip>
            ) : link}
          </li>
        );
      })}
    </ul>
  );
}

/** Contenu de la barre : identique sur grand écran et dans le tiroir du téléphone. */
export function SidebarBody({
  home, groups, progress, collapsed = false, canSearch, onSearch, onNavigate,
}: {
  home: string;
  groups: NavGroup[];
  progress: SidebarProgress | null;
  collapsed?: boolean;
  canSearch: boolean;
  onSearch: () => void;
  onNavigate?: () => void;
}) {
  const scroller = useScrollFade();
  return (
    <>
      <CircuitLines className="absolute inset-x-0 bottom-0 -z-10 h-64 w-full text-sky-300/30" />
      <div className={cn("flex shrink-0 items-center pb-4 pt-5", collapsed ? "justify-center px-3" : "px-5")}>
        <Brand href={home} className={cn("min-w-0 text-[0.9rem] text-ink-foreground", collapsed && "[&>span:last-child]:hidden")} />
      </div>
      {canSearch && <div className={cn("shrink-0 pb-4", collapsed ? "px-3" : "px-5")}><SidebarSearch collapsed={collapsed} onOpen={onSearch} /></div>}
      <div ref={scroller} className={cn("no-scrollbar scroll-fade min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-3", collapsed ? "px-3" : "px-5")}>
        <NavSections groups={groups} collapsed={collapsed} onNavigate={onNavigate} />
      </div>
      <div className={cn("shrink-0 border-t border-ink-foreground/10 py-4", collapsed ? "px-3" : "px-5")}>
        {progress ? <ProgressFooter progress={progress} collapsed={collapsed} onNavigate={onNavigate} /> : <StaffFooter collapsed={collapsed} onNavigate={onNavigate} />}
      </div>
    </>
  );
}
