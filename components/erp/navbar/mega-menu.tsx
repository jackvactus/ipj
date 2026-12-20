"use client";

import { ArrowRight, ChevronDown, Search, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ICONS, QUICK_ACTIONS, normalize, type NavItem, type Section, type ShellGroup } from "@/components/erp/navbar/model";
import { cn } from "@/lib/utils";

type Props = {
  direct: ShellGroup[]; sections: Section[]; activeHref?: string; activeSection?: string; hrefs: Set<string>;
  isFavorite: (href: string) => boolean; toggleFavorite: (item: NavItem) => void;
};

const OPEN_DELAY = 90;
const CLOSE_DELAY = 200;

/**
 * Navigation principale horizontale. Chaque section ouvre un grand panneau :
 * modules et écrans en colonnes, filtre, favoris et créations rapides.
 * Souris : ouverture au survol avec un délai d'intention. Clavier : flèches, Entrée, Échap.
 */
export function MegaNav({ direct, sections, activeHref, activeSection, hrefs, isFavorite, toggleFavorite }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const triggers = useRef<Record<string, HTMLButtonElement | HTMLAnchorElement | null>>({});
  const bar = useRef<HTMLDivElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const [hover, setHover] = useState<{ left: number; width: number; top: number; height: number } | null>(null);
  /** Le fond de survol glisse vers l'entrée pointée ou focalisée. */
  const follow = (el: HTMLElement | null) => setHover(el ? { left: el.offsetLeft, width: el.offsetWidth, top: el.offsetTop, height: el.offsetHeight } : null);

  const schedule = (fn: () => void, delay: number) => { clearTimeout(timer.current); timer.current = setTimeout(fn, delay); };
  const close = () => { clearTimeout(timer.current); setOpen(null); };
  useEffect(() => close(), [pathname]);
  useEffect(() => setFilter(""), [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Clic hors du menu ou touche Échap : le panneau se ferme.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!region.current?.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { const name = open; close(); triggers.current[name]?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  // Trait coulissant sous la section de la page courante (ou sous le menu ouvert).
  const marked = open ?? activeSection ?? (direct.find((g) => g.links.some((l) => l.href === activeHref))?.title);
  useLayoutEffect(() => {
    const el = marked ? triggers.current[marked] : null;
    if (!el || !bar.current) { setIndicator(null); return; }
    const place = () => setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    place();
    const ro = new ResizeObserver(place);
    ro.observe(bar.current);
    return () => ro.disconnect();
  }, [marked]);

  const order = [...direct.map((g) => g.title), ...sections.map((s) => s.name)];
  /** Flèches gauche/droite : passe au voisin ; si un panneau est ouvert, il suit le focus. */
  const moveTo = (name: string, delta: number) => {
    const next = order[(order.indexOf(name) + delta + order.length) % order.length];
    triggers.current[next]?.focus();
    if (open) setOpen(sections.some((s) => s.name === next) ? next : null);
  };
  const onTriggerKey = (e: React.KeyboardEvent, name: string) => {
    if (e.key === "ArrowRight") { e.preventDefault(); moveTo(name, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); moveTo(name, -1); }
    else if (e.key === "ArrowDown" && sections.some((s) => s.name === name)) {
      e.preventDefault(); setOpen(name);
      requestAnimationFrame(() => region.current?.querySelector<HTMLElement>("[data-panel] input, [data-panel] a")?.focus());
    }
  };

  const section = sections.find((s) => s.name === open);
  const words = normalize(filter).split(/\s+/).filter(Boolean);
  const groups = useMemo(() => (section?.groups ?? [])
    .map((g) => ({ ...g, links: g.links.filter((l) => words.every((w) => normalize(`${g.title} ${l.label}`).includes(w))) }))
    .filter((g) => g.links.length > 0), [section, words.join(" ")]); // eslint-disable-line react-hooks/exhaustive-deps
  const sectionHrefs = new Set(section?.groups.flatMap((g) => g.links.map((l) => l.href)) ?? []);
  const quick = QUICK_ACTIONS.filter((a) => hrefs.has(a.needs) && sectionHrefs.has(a.needs));
  const pageCount = section?.groups.reduce((n, g) => n + g.links.length, 0) ?? 0;

  return (
    <div ref={region} className="relative min-w-0 flex-1" onPointerLeave={(e) => { if (e.pointerType === "mouse" && open) schedule(() => setOpen(null), CLOSE_DELAY); }}
      onPointerEnter={() => clearTimeout(timer.current)}>
      <div ref={bar} role="menubar" aria-label="Menu principal" className="no-scrollbar relative flex h-full items-center gap-1 overflow-x-auto"
        onPointerOver={(e) => { if (e.pointerType === "mouse") follow((e.target as HTMLElement).closest<HTMLElement>("[data-trigger]")); }}
        onPointerLeave={() => setHover(null)} onFocus={(e) => follow((e.target as HTMLElement).closest<HTMLElement>("[data-trigger]"))} onBlur={() => setHover(null)}>
        <span aria-hidden className="erp-hover" style={hover ? { left: hover.left, width: hover.width, top: hover.top, height: hover.height, opacity: 1 } : { opacity: 0 }} />
        {direct.map((g) => {
          const Icon = ICONS[g.icon];
          const here = g.links.some((l) => l.href === activeHref);
          return (
            <Link key={g.title} ref={(el) => { triggers.current[g.title] = el; }} href={g.links[0].href} role="menuitem" data-trigger aria-current={here ? "page" : undefined}
              onKeyDown={(e) => onTriggerKey(e, g.title)} onPointerEnter={(e) => { if (e.pointerType === "mouse" && open) setOpen(null); }}
              className={cn("erp-trigger", here && "erp-trigger-active")}>
              <Icon aria-hidden />{g.title}
            </Link>
          );
        })}
        {sections.map((s) => {
          const Icon = s.icon;
          const isOpen = open === s.name;
          return (
            <button key={s.name} ref={(el) => { triggers.current[s.name] = el; }} type="button" role="menuitem" data-trigger aria-haspopup="true" aria-expanded={isOpen} aria-controls="erp-mega-panel"
              onClick={() => setOpen(isOpen ? null : s.name)} onKeyDown={(e) => onTriggerKey(e, s.name)}
              onPointerEnter={(e) => { if (e.pointerType !== "mouse") return; schedule(() => setOpen(s.name), open ? 0 : OPEN_DELAY); }}
              className={cn("erp-trigger", (activeSection === s.name || isOpen) && "erp-trigger-active")}>
              <Icon aria-hidden />{s.name}
              <ChevronDown aria-hidden className={cn("h-4 w-4 opacity-60 transition-transform duration-300", isOpen && "rotate-180")} />
            </button>
          );
        })}
        {indicator && <span aria-hidden className="pointer-events-none absolute bottom-0 z-[2] h-[3px] rounded-t-full bg-gradient-to-r from-primary to-highlight shadow-[0_-2px_10px_hsl(var(--primary)/0.45)] transition-[left,width] duration-300 ease-out" style={{ left: indicator.left + 12, width: Math.max(0, indicator.width - 24) }} />}
      </div>

      {section && (
        <div id="erp-mega-panel" data-panel role="menu" aria-label={section.name}
          className="fixed inset-x-0 top-[var(--erp-header,6.25rem)] z-40 border-b bg-popover/[0.98] shadow-lift backdrop-blur-xl animate-in fade-in-0 slide-in-from-top-2 duration-200">
          <div className="mx-auto flex max-h-[min(74dvh,44rem)] max-w-[1600px] gap-8 overflow-y-auto px-6 py-6 lg:px-8">
            <div className="min-w-0 flex-1">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-soft"><section.icon aria-hidden className="h-6 w-6" /></span>
                <div className="mr-auto"><p className="font-display text-xl font-extrabold leading-tight">{section.name}</p><p className="text-xs text-muted-foreground">{section.groups.length} module{section.groups.length > 1 ? "s" : ""} · {pageCount} écran{pageCount > 1 ? "s" : ""}</p></div>
                {pageCount > 8 && (
                  <label className="relative w-64">
                    <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={`Filtrer dans ${section.name}…`} aria-label={`Filtrer les écrans de ${section.name}`}
                      onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); region.current?.querySelector<HTMLElement>("[data-panel] [data-link]")?.focus(); } }}
                      className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/20" />
                  </label>
                )}
              </div>
              <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {groups.map((g, i) => {
                  const Icon = ICONS[g.icon];
                  return (
                    <div key={g.title} className="stagger min-w-0" style={{ ["--i" as string]: i }}>
                      <p className="mb-2 flex items-center gap-2.5 text-[0.95rem] font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon aria-hidden className="h-4 w-4" /></span>{g.title}</p>
                      <ul className="space-y-0.5 border-l border-border pl-3">
                        {g.links.map((l) => {
                          const fav = isFavorite(l.href);
                          const current = l.href === activeHref;
                          return (
                            <li key={l.href} className="group/item flex items-center">
                              <Link href={l.href} data-link role="menuitem" aria-current={current ? "page" : undefined}
                                onKeyDown={(e) => {
                                  const links = Array.from(region.current?.querySelectorAll<HTMLElement>("[data-panel] [data-link]") ?? []);
                                  const i = links.indexOf(e.currentTarget);
                                  if (e.key === "ArrowDown") { e.preventDefault(); links[i + 1]?.focus(); }
                                  if (e.key === "ArrowUp") { e.preventDefault(); (links[i - 1] ?? region.current?.querySelector<HTMLElement>("[data-panel] input"))?.focus(); }
                                }}
                                className={cn("min-w-0 flex-1 truncate rounded-lg px-2.5 py-2 text-[0.92rem] transition-all hover:translate-x-0.5 focus-visible:bg-accent focus-visible:outline-none",
                                  current ? "bg-accent font-bold text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                                {l.label}
                              </Link>
                              <button type="button" onClick={() => toggleFavorite({ href: l.href, label: l.label, hint: g.title })} aria-pressed={fav}
                                aria-label={fav ? `Retirer ${l.label} des favoris` : `Ajouter ${l.label} aux favoris`}
                                className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-md transition-[opacity,color] hover:text-highlight focus-visible:opacity-100", fav ? "text-highlight" : "text-muted-foreground opacity-0 group-hover/item:opacity-100")}>
                                <Star aria-hidden className={cn("h-3.5 w-3.5", fav && "fill-current")} />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
                {groups.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">Aucun écran ne correspond à « {filter} ».</p>}
              </div>
            </div>
            {quick.length > 0 && (
              <aside className="hidden w-64 shrink-0 rounded-xl border bg-muted/40 p-4 lg:block">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">Actions rapides</p>
                <ul className="mt-3 space-y-1">
                  {quick.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link href={href} data-link className="group flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-semibold transition-colors hover:bg-background focus-visible:bg-background focus-visible:outline-none">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-background text-primary shadow-sm"><Icon aria-hidden className="h-4 w-4" /></span>
                        <span className="flex-1">{label}</span><ArrowRight aria-hidden className="h-4 w-4 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-60" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
