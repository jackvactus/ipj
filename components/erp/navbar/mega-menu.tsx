"use client";

import { ArrowRight, ChevronDown, MoreHorizontal, Search, Star } from "lucide-react";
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
  // Pas de défilement horizontal : les entrées qui ne tiennent pas passent dans le menu « Plus ».
  const order = [...direct.map((g) => g.title), ...sections.map((s) => s.name)];
  const orderKey = order.join("|");
  const [visible, setVisible] = useState(order.length);
  const [epoch, setEpoch] = useState(0);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const widths = useRef<number[]>([]);
  useEffect(() => {
    // Taille du texte ou icônes changées dans Apparence : tout remesurer.
    const again = () => { wide.current = 0; setTight(false); setVisible(order.length); setEpoch((e) => e + 1); };
    window.addEventListener("gnosis:appearance", again);
    return () => window.removeEventListener("gnosis:appearance", again);
  }, [order.length]);
  // Deux étapes quand la place manque : d'abord sans icônes (« serré »), ensuite le menu « Plus ».
  const [tight, setTight] = useState(false);
  const wide = useRef(0);
  useLayoutEffect(() => {
    const host = region.current;
    if (!host) return;
    const GAP = 4, MORE = 118;
    const measure = () => {
      order.forEach((name, i) => { const t = triggers.current[name]; if (t && t.offsetWidth > 0) widths.current[i] = t.offsetWidth; });
      const avail = host.clientWidth;
      const total = widths.current.slice(0, order.length).reduce((sum, w) => sum + w + GAP, 0);
      if (!tight && visible === order.length) wide.current = total;
      if (!tight && total > avail) { setTight(true); setVisible(order.length); setEpoch((e) => e + 1); return; }
      if (tight && wide.current && wide.current <= avail) { setTight(false); setVisible(order.length); setEpoch((e) => e + 1); return; }
      if (total <= avail) { setVisible(order.length); return; }
      let used = MORE, n = 0;
      for (const w of widths.current.slice(0, order.length)) { if (used + w + GAP > avail) break; used += w + GAP; n++; }
      setVisible(Math.max(1, n));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, [orderKey, epoch, tight]); // eslint-disable-line react-hooks/exhaustive-deps
  const hidden = order.slice(visible);
  const isHidden = (name: string) => hidden.includes(name);
  useEffect(() => { if (!more) return; const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMore(false); }; document.addEventListener("keydown", onKey); return () => document.removeEventListener("keydown", onKey); }, [more]);
  useEffect(() => setMore(false), [pathname, open]);

  /** Position horizontale de la flèche du panneau, sous la section ouverte. */
  const caret = (() => { const t = open ? triggers.current[open] : null; const el = t && t.offsetWidth > 0 ? t : open ? moreRef.current : null; if (!el) return null; const r = el.getBoundingClientRect(); return r.left + r.width / 2; })();

  const marked = open ?? activeSection ?? (direct.find((g) => g.links.some((l) => l.href === activeHref))?.title);
  useLayoutEffect(() => {
    const t = marked ? triggers.current[marked] : null;
    const el = t && marked && !isHidden(marked) ? t : null;
    if (!el || !bar.current) { setIndicator(null); return; }
    const place = () => setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    place();
    const ro = new ResizeObserver(place);
    ro.observe(bar.current);
    return () => ro.disconnect();
  }, [marked, visible]); // eslint-disable-line react-hooks/exhaustive-deps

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
  /** Section d'un seul module (Administration, par exemple) : ses écrans s'étalent sur plusieurs colonnes. */
  const single = groups.length === 1;

  return (
    <div ref={region} className="relative flex h-full min-w-0 flex-1 items-center" onPointerLeave={(e) => { if (e.pointerType === "mouse" && open) schedule(() => setOpen(null), CLOSE_DELAY); }}
      onPointerEnter={() => clearTimeout(timer.current)}>
      <div ref={bar} role="menubar" aria-label="Menu principal" onPointerEnter={() => { if (open) clearTimeout(timer.current); }} className={cn("relative flex h-full min-w-0 items-center gap-1 overflow-hidden", tight && "erp-tight")}
        onPointerOver={(e) => { if (e.pointerType === "mouse") follow((e.target as HTMLElement).closest<HTMLElement>("[data-trigger]")); }}
        onPointerLeave={() => setHover(null)} onFocus={(e) => follow((e.target as HTMLElement).closest<HTMLElement>("[data-trigger]"))} onBlur={() => setHover(null)}>
        <span aria-hidden className="erp-hover" style={hover ? { left: hover.left, width: hover.width, top: hover.top, height: hover.height, opacity: 1 } : { opacity: 0 }} />
        {direct.map((g) => {
          const Icon = ICONS[g.icon];
          const here = g.links.some((l) => l.href === activeHref);
          return (
            <Link key={g.title} ref={(el) => { triggers.current[g.title] = el; }} href={g.links[0].href} role="menuitem" data-trigger aria-current={here ? "page" : undefined}
              onKeyDown={(e) => onTriggerKey(e, g.title)} onPointerEnter={(e) => { if (e.pointerType === "mouse" && open) setOpen(null); }}
              className={cn("erp-trigger", here && "erp-trigger-active", isHidden(g.title) && "hidden")}>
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
              className={cn("erp-trigger", (activeSection === s.name || isOpen) && "erp-trigger-active", isHidden(s.name) && "hidden")}>
              <Icon aria-hidden />{s.name}
              <ChevronDown aria-hidden className={cn("h-4 w-4 opacity-60 transition-transform duration-300", isOpen && "rotate-180")} />
            </button>
          );
        })}
        {indicator && <span aria-hidden className="pointer-events-none absolute bottom-0 z-[2] h-[3px] rounded-t-full bg-gradient-to-r from-primary to-highlight shadow-[0_-2px_10px_hsl(var(--primary)/0.45)] transition-[left,width] duration-300 ease-out" style={{ left: indicator.left + 12, width: Math.max(0, indicator.width - 24) }} />}
      </div>
      {hidden.length > 0 && (
        <div className="relative shrink-0">
          <button ref={moreRef} type="button" onClick={() => setMore((m) => !m)} aria-haspopup="true" aria-expanded={more}
            className={cn("erp-trigger", (more || (marked && isHidden(marked))) && "erp-trigger-active")}>
            <MoreHorizontal aria-hidden />Plus<span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary/15 px-1 text-[11px] font-bold text-primary">{hidden.length}</span>
          </button>
          {more && (
            <div role="menu" aria-label="Autres sections" className="erp-drop absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 rounded-2xl border bg-popover p-2 shadow-[0_24px_60px_-24px_hsl(var(--foreground)/0.45)]">
              {hidden.map((name) => {
                const g = direct.find((d) => d.title === name);
                const sec = sections.find((x) => x.name === name);
                const Icon = g ? ICONS[g.icon] : sec!.icon;
                const cls = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors hover:bg-muted";
                return g ? (
                  <Link key={name} href={g.links[0].href} role="menuitem" className={cls}><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon aria-hidden className="h-4 w-4" /></span>{name}</Link>
                ) : (
                  <button key={name} type="button" role="menuitem" onClick={() => { setMore(false); setOpen(name); }} className={cls}>
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon aria-hidden className="h-4 w-4" /></span>
                    <span className="flex-1">{name}</span><span className="text-xs font-normal text-muted-foreground">{sec!.groups.length} module{sec!.groups.length > 1 ? "s" : ""}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section && (
        <>
        {/* Voile sous le panneau : il assombrit la page et ferme le menu au clic. */}
        <div aria-hidden onPointerDown={close} onPointerEnter={(e) => { if (e.pointerType === "mouse") schedule(() => setOpen(null), CLOSE_DELAY + 150); }} className="erp-veil fixed inset-x-0 top-[var(--erp-header,6.25rem)] z-30 h-[100dvh] bg-foreground/15 backdrop-blur-[2px]" />
        <div id="erp-mega-panel" data-panel role="menu" aria-label={section.name} onPointerEnter={() => clearTimeout(timer.current)}
          className="erp-drop fixed inset-x-0 top-[var(--erp-header,6.25rem)] z-40 border-b bg-popover shadow-[0_30px_60px_-30px_hsl(var(--foreground)/0.45)]">
          {caret != null && <span aria-hidden className="absolute -top-[7px] h-3.5 w-3.5 rotate-45 rounded-[3px] border-l border-t bg-popover transition-[left] duration-300 ease-out" style={{ left: caret - 7 }} />}
          <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
          <div key={section.name} className="mx-auto flex max-h-[calc(100dvh-var(--erp-header,6rem)-1.5rem)] max-w-[1600px] gap-8 overflow-y-auto px-6 py-6 animate-in fade-in-0 duration-300 lg:px-8">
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
              <div className={cn(single ? "grid grid-cols-1" : "columns-1 gap-5 sm:columns-2 xl:columns-3 2xl:columns-4")}>
                {groups.map((g, i) => {
                  const Icon = ICONS[g.icon];
                  return (
                    <div key={g.title} className="erp-col mb-3 min-w-0 break-inside-avoid rounded-xl p-2 transition-colors hover:bg-muted/40" style={{ ["--i" as string]: i }}>
                      <p className="mb-2 flex items-center gap-2.5 text-[0.95rem] font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon aria-hidden className="h-4 w-4" /></span>{g.title}</p>
                      <ul className={cn(single ? "grid gap-x-4 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-0.5 border-l border-border pl-3")}>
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
                                className={cn("min-w-0 flex-1 truncate rounded-lg px-2.5 py-1.5 text-[0.9rem] transition-all hover:translate-x-0.5 focus-visible:bg-accent focus-visible:outline-none",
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
                {groups.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Aucun écran ne correspond à « {filter} ».</p>}
              </div>
            </div>
            {quick.length > 0 && (
              <aside className="erp-col hidden w-72 shrink-0 self-start rounded-2xl border bg-gradient-to-b from-primary/[0.06] to-muted/30 p-4 lg:block" style={{ ["--i" as string]: groups.length }}>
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
        </>
      )}
    </div>
  );
}
