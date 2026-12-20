"use client";

import { ChevronDown, ChevronsLeft, ChevronsRight, Clock, Search, Star, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ICONS, normalize, type NavItem, type Section, type ShellGroup } from "@/components/erp/navbar/model";
import { setAppearance, type NavLayout } from "@/lib/appearance";
import { cn } from "@/lib/utils";

type Props = {
  layout: NavLayout; direct: ShellGroup[]; sections: Section[]; activeHref?: string; fav: NavItem[]; recent: (NavItem & { at: number })[];
  footer?: React.ReactNode;
};

const OPEN_KEY = "gnosis-sidebar-open";

/**
 * Barre latérale de l'ERP (alternative à la barre du haut, choisie dans Apparence).
 * Pleine : sections et modules dépliables, filtre, favoris et récents.
 * Réduite (rail) : une icône par section, ses modules s'ouvrent au survol ou au clic.
 */
export function ErpSidebar({ layout, direct, sections, activeHref, fav, recent, footer }: Props) {
  const rail = layout === "rail";
  const [query, setQuery] = useState("");
  const activeGroup = useMemo(() => sections.flatMap((s) => s.groups).find((g) => g.links.some((l) => l.href === activeHref))?.title, [sections, activeHref]);
  const [open, setOpen] = useState<string[]>([]);
  useEffect(() => {
    try { setOpen(JSON.parse(localStorage.getItem(OPEN_KEY) ?? "[]")); } catch { /* préférence illisible */ }
  }, []);
  // Le module de la page courante est toujours déplié.
  useEffect(() => { if (activeGroup) setOpen((o) => (o.includes(activeGroup) ? o : [...o, activeGroup])); }, [activeGroup]);
  const toggle = (title: string) => setOpen((o) => {
    const next = o.includes(title) ? o.filter((t) => t !== title) : [...o, title];
    localStorage.setItem(OPEN_KEY, JSON.stringify(next));
    return next;
  });

  // Rail : panneau flottant de la section survolée.
  const [fly, setFly] = useState<{ name: string; top: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = (name: string, el: HTMLElement) => {
    clearTimeout(timer.current);
    // Sous la barre du haut, et assez haut pour laisser de la place au panneau.
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--erp-header")) || 72;
    const top = Math.max(header + 8, Math.min(el.getBoundingClientRect().top - 12, window.innerHeight - 520));
    setFly({ name, top });
  };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setFly(null), 180); };
  useEffect(() => setFly(null), [activeHref]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const words = normalize(query).split(/\s+/).filter(Boolean);
  const match = (g: ShellGroup, label: string) => words.every((w) => normalize(`${g.section} ${g.title} ${label}`).includes(w));
  const flySection = sections.find((s) => s.name === fly?.name);
  const link = (href: string) => cn("flex min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-[0.88rem] transition-all hover:translate-x-0.5",
    href === activeHref ? "bg-accent font-bold text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground");

  return (
    <aside aria-label="Menu latéral" className="erp-sidebar no-print z-30 shrink-0 flex-col border-r bg-card transition-[width] duration-300">
      {!rail && (
        <div className="border-b p-3">
          <label className="relative block">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtrer le menu…" aria-label="Filtrer le menu latéral"
              className="h-9 w-full rounded-lg border bg-background pl-9 pr-8 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Effacer le filtre" className="absolute right-1.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted"><X className="h-3.5 w-3.5" /></button>}
          </label>
        </div>
      )}

      <nav className={cn("no-scrollbar min-h-0 flex-1 overflow-y-auto", rail ? "space-y-1 px-2 py-3" : "p-3")}>
        {/* Accès directs (tableau de bord…) */}
        {direct.map((g) => {
          const Icon = ICONS[g.icon];
          const here = g.links.some((l) => l.href === activeHref);
          if (!rail && words.length && !g.links.some((l) => match(g, l.label))) return null;
          return (
            <Link key={g.title} href={g.links[0].href} title={rail ? g.title : undefined} aria-current={here ? "page" : undefined}
              className={cn("group relative mb-1 flex items-center gap-3 rounded-xl font-semibold transition-all", rail ? "h-11 justify-center" : "h-10 px-2.5 text-[0.92rem]",
                here ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-soft" : "text-foreground/80 hover:bg-muted hover:text-foreground")}>
              <Icon aria-hidden className="h-[1.15rem] w-[1.15rem] shrink-0" />{!rail && <span className="truncate">{g.title}</span>}
            </Link>
          );
        })}

        {!rail && !query && fav.length > 0 && (
          <div className="mb-3 mt-3">
            <p className="mb-1 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">Favoris</p>
            {fav.slice(0, 6).map((f) => <Link key={f.href} href={f.href} className={link(f.href)}><Star aria-hidden className="h-3.5 w-3.5 shrink-0 fill-highlight text-highlight" /><span className="truncate">{f.label}</span></Link>)}
          </div>
        )}
        {!rail && !query && recent.length > 0 && (
          <div className="mb-3">
            <p className="mb-1 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">Récents</p>
            {recent.slice(0, 3).map((r) => <Link key={r.href} href={r.href} className={link(r.href)}><Clock aria-hidden className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{r.label}</span></Link>)}
          </div>
        )}

        {sections.map((s) => {
          const SIcon = s.icon;
          const here = s.groups.some((g) => g.links.some((l) => l.href === activeHref));
          if (rail) {
            return (
              <button key={s.name} type="button" aria-label={s.name} aria-expanded={fly?.name === s.name} aria-haspopup="true"
                onPointerEnter={(e) => { if (e.pointerType === "mouse") show(s.name, e.currentTarget); }} onPointerLeave={hide}
                onClick={(e) => (fly?.name === s.name ? setFly(null) : show(s.name, e.currentTarget))} onFocus={(e) => show(s.name, e.currentTarget)}
                className={cn("relative flex h-11 w-full items-center justify-center rounded-xl transition-all hover:bg-muted", (here || fly?.name === s.name) && "bg-primary/10 text-primary")}>
                {here && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gradient-to-b from-primary to-highlight" />}
                <SIcon aria-hidden className="h-5 w-5" />
              </button>
            );
          }
          const groups = s.groups.map((g) => ({ ...g, links: g.links.filter((l) => match(g, l.label)) })).filter((g) => g.links.length);
          if (!groups.length) return null;
          return (
            <div key={s.name} className="mt-4">
              <p className={cn("mb-1 flex items-center gap-2 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.16em]", here ? "text-primary" : "text-muted-foreground")}><SIcon aria-hidden className="h-3.5 w-3.5" />{s.name}</p>
              {groups.map((g) => {
                const Icon = ICONS[g.icon];
                const expanded = !!query || open.includes(g.title);
                const current = g.links.some((l) => l.href === activeHref);
                if (g.links.length === 1) {
                  return (
                    <Link key={g.title} href={g.links[0].href} aria-current={current ? "page" : undefined}
                      className={cn("flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[0.9rem] font-semibold transition-colors", current ? "bg-accent text-accent-foreground" : "text-foreground/80 hover:bg-muted hover:text-foreground")}>
                      <Icon aria-hidden className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{g.title}</span>
                    </Link>
                  );
                }
                return (
                  <div key={g.title}>
                    <button type="button" aria-expanded={expanded} onClick={() => toggle(g.title)}
                      className={cn("flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[0.9rem] font-semibold transition-colors hover:bg-muted", current ? "text-primary" : "text-foreground/80")}>
                      <Icon aria-hidden className="h-4 w-4 shrink-0 text-primary" /><span className="flex-1 truncate">{g.title}</span>
                      <span className="rounded-full bg-muted px-1.5 text-[10px] font-bold text-muted-foreground">{g.links.length}</span>
                      <ChevronDown aria-hidden className={cn("h-3.5 w-3.5 opacity-50 transition-transform duration-200", expanded && "rotate-180")} />
                    </button>
                    {expanded && (
                      <ul className="erp-col mb-1 ml-[1.15rem] space-y-0.5 border-l border-border pl-2">
                        {g.links.map((l) => <li key={l.href}><Link href={l.href} aria-current={l.href === activeHref ? "page" : undefined} className={link(l.href)}><span className="truncate">{l.label}</span></Link></li>)}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
        {!rail && query && sections.every((s) => !s.groups.some((g) => g.links.some((l) => match(g, l.label)))) && <p className="py-6 text-center text-sm text-muted-foreground">Aucun écran ne correspond.</p>}
      </nav>

      <div className={cn("border-t p-2", rail ? "space-y-2" : "flex items-center gap-2")}>
        {footer}
        <button type="button" onClick={() => setAppearance({ nav: rail ? "side" : "rail" })} title={rail ? "Déplier la barre latérale ( [ )" : "Réduire la barre latérale ( [ )"}
          aria-label={rail ? "Déplier la barre latérale" : "Réduire la barre latérale"}
          className={cn("grid h-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", rail ? "w-full" : "ml-auto w-9")}>
          {rail ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Rail : panneau de la section, à droite de l'icône */}
      {rail && flySection && fly && (
        <div role="menu" aria-label={flySection.name} onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={hide}
          className="erp-drop fixed left-[4.75rem] z-50 w-[min(58rem,calc(100vw-6rem))] overflow-y-auto rounded-2xl border bg-popover p-4 shadow-[0_24px_60px_-24px_hsl(var(--foreground)/0.45)]"
          style={{ top: fly.top, maxHeight: `calc(100dvh - ${fly.top}px - 0.75rem)` }}>
          <p className="mb-3 flex items-center gap-2.5 font-display text-lg font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground"><flySection.icon aria-hidden className="h-4 w-4" /></span>{flySection.name}</p>
          <div className="columns-1 gap-5 sm:columns-2 xl:columns-3">
            {flySection.groups.map((g) => {
              const Icon = ICONS[g.icon];
              return (
                <div key={g.title} className="mb-3 break-inside-avoid">
                  <p className="mb-1 flex items-center gap-2 text-sm font-bold"><Icon aria-hidden className="h-4 w-4 text-primary" />{g.title}</p>
                  <ul className="space-y-0.5 border-l border-border pl-2">
                    {g.links.map((l) => <li key={l.href}><Link href={l.href} role="menuitem" className={cn(link(l.href), "py-1")}><span className="truncate">{l.label}</span></Link></li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
