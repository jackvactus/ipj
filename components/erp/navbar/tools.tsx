"use client";

import {
  ArrowUp, Bell, BellOff, Check, CheckCheck, ChevronDown, ChevronsUpDown, Clock, Expand, History, Keyboard, Link2, LogOut, Maximize2, Minimize2, Palette,
  Plus, Printer, RefreshCw, Search, Star, StarOff, Trash2, UserCog, WifiOff, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { normalize, relative, type NavItem, type QUICK_ACTIONS, type ShellGroup, type ShellNotice } from "@/components/erp/navbar/model";
import { InstallButton } from "@/components/pwa/install";
import { ThemeMenuItem } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { setEstablishment } from "@/lib/actions/erp";
import { signOut } from "@/lib/actions/auth";
import { initials } from "@/lib/erp/format";
import { cn } from "@/lib/utils";

export type Establishment = { id: string; name: string; code: string; city: string | null };
type Quick = (typeof QUICK_ACTIONS)[number];

/** Bouton icône carré avec infobulle : la base de tous les outils de la barre. */
export function ToolButton({ label, shortcut, className, children, ...props }: React.ComponentProps<typeof Button> & { label: string; shortcut?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} className={cn("relative h-10 w-10 shrink-0 rounded-xl text-muted-foreground transition-all hover:-translate-y-px hover:bg-muted hover:text-foreground [&_svg]:h-[1.15rem] [&_svg]:w-[1.15rem]", className)} {...props}>{children}</Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex items-center gap-2">{label}{shortcut && <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">{shortcut}</kbd>}</TooltipContent>
    </Tooltip>
  );
}

/* ─── Établissement ───────────────────────────────────────────────────── */

export function EstablishmentSwitcher({ establishments, current, compact }: { establishments: Establishment[]; current: { id: string; name: string; code: string; year: string | null }; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const many = establishments.length > 1;
  const shown = establishments.filter((e) => normalize(`${e.name} ${e.code} ${e.city ?? ""}`).includes(normalize(query.trim())));
  const badge = <span className={cn("grid shrink-0 place-items-center rounded-lg bg-primary font-extrabold tracking-wide text-primary-foreground shadow-soft", compact ? "h-9 w-9 text-[10px]" : "h-10 w-10 text-[11px]")}>{current.code.slice(0, 4)}</span>;
  return (
    <DropdownMenu onOpenChange={(o) => !o && setQuery("")}>
      <DropdownMenuTrigger asChild disabled={!many}>
        <button type="button" className="group flex min-w-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-muted disabled:cursor-default disabled:hover:bg-transparent">
          {badge}
          {!compact && (
            <span className="hidden min-w-0 max-w-[9rem] xl:block 2xl:max-w-[13rem]">
              <span className="block truncate text-[0.95rem] font-bold leading-tight">{current.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{current.year ? `Année ${current.year}` : "Aucune année en cours"}</span>
            </span>
          )}
          {many && <ChevronsUpDown aria-hidden className={cn("h-4 w-4 shrink-0 text-muted-foreground", pending && "animate-pulse")} />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel>Changer d’établissement</DropdownMenuLabel>
        {establishments.length > 5 && (
          <div className="px-2 pb-1.5">
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder="Nom, code, ville…" aria-label="Filtrer les établissements"
              className="h-8 w-full rounded-md border bg-background px-2.5 text-sm outline-none focus:border-primary" />
          </div>
        )}
        <div className="max-h-72 overflow-y-auto">
          {shown.map((e) => (
            <DropdownMenuItem key={e.id} disabled={e.id === current.id} onSelect={() => start(async () => { await setEstablishment(e.id); router.refresh(); toast.success(`Établissement : ${e.name}`); })}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-[9px] font-extrabold">{e.code.slice(0, 4)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate">{e.name}</span>{e.city && <span className="block text-xs text-muted-foreground">{e.city}</span>}</span>
              {e.id === current.id && <Check aria-hidden className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
          {shown.length === 0 && <p className="px-2 py-4 text-center text-sm text-muted-foreground">Aucun établissement.</p>}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/demarrage"><Plus className="h-4 w-4" /> Rejoindre ou créer une école</Link></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─── Horloge, connexion et synchronisation ───────────────────────────── */

/** Heure locale, rendue seulement après montage pour éviter un écart d'hydratation. */
export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 15_000); return () => clearInterval(t); }, []);
  if (!now) return <span className="hidden h-10 w-[4.75rem] 2xl:block" />;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="hidden h-10 items-center gap-1.5 rounded-xl px-2.5 font-mono text-sm font-bold tabular-nums text-muted-foreground 2xl:inline-flex">
          <Clock aria-hidden className="h-3.5 w-3.5" />{now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">{now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</TooltipContent>
    </Tooltip>
  );
}

/** Connexion et fraîcheur des données : « Synchronisé il y a 2 min », bascule hors ligne annoncée. */
export function SyncStatus({ syncedAt }: { syncedAt: number }) {
  const [online, setOnline] = useState(true);
  const [, tick] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    const update = () => {
      const on = navigator.onLine;
      setOnline(on);
      if (!first.current) on ? toast.success("Connexion rétablie.") : toast.warning("Hors connexion : les modifications ne seront pas enregistrées.");
      first.current = false;
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); clearInterval(t); };
  }, []);
  return (
    <span role="status" className={cn("hidden h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold xl:inline-flex",
      online ? "border-success/30 bg-success/10 text-success" : "border-destructive/30 bg-destructive/10 text-destructive")}>
      {online ? <><span aria-hidden className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-50" /><span className="relative h-2 w-2 rounded-full bg-current" /></span><span className="2xl:hidden">En ligne</span><span className="hidden 2xl:inline">Synchronisé · {relative(syncedAt)}</span></>
        : <><WifiOff aria-hidden className="h-3.5 w-3.5" />Hors connexion</>}
    </span>
  );
}

export function RefreshButton({ onRefreshed }: { onRefreshed: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <ToolButton label="Actualiser les données" shortcut="G R" disabled={pending} onClick={() => start(() => { router.refresh(); onRefreshed(); })}>
      <RefreshCw aria-hidden className={cn("h-4 w-4", pending && "animate-spin")} />
    </ToolButton>
  );
}

export function useFullscreen() {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => toast.error("Plein écran indisponible sur cet appareil."));
  return { full, toggle };
}

export function FullscreenButton() {
  const { full, toggle } = useFullscreen();
  return <ToolButton label={full ? "Quitter le plein écran" : "Plein écran"} shortcut="⇧ F" className="hidden xl:inline-flex" onClick={toggle}>{full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</ToolButton>;
}

/* ─── Notifications ───────────────────────────────────────────────────── */

const signature = (n: ShellNotice) => `${n.id}:${n.text}`;

export function NotificationsMenu({ notices, seen, markSeen, open, onOpenChange }: {
  notices: ShellNotice[]; seen: string[]; markSeen: (ids: string[]) => void; open: boolean; onOpenChange: (o: boolean) => void;
}) {
  const unseen = notices.filter((n) => !seen.includes(signature(n)));
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-10 w-10 shrink-0 rounded-xl text-muted-foreground transition-all hover:-translate-y-px hover:text-foreground" aria-label={`Notifications : ${notices.length} à traiter, ${unseen.length} nouvelle(s)`}>
              <Bell aria-hidden className={cn("h-[1.15rem] w-[1.15rem]", unseen.length > 0 && "animate-wiggle")} />
              {notices.length > 0 && (
                <span className={cn("absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold ring-2 ring-background", unseen.length ? "bg-destructive text-destructive-foreground" : "bg-muted-foreground/70 text-background")}>
                  {notices.length > 99 ? "99+" : notices.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">Notifications</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-bold">À traiter <span className="ml-1 rounded-full bg-muted px-1.5 text-xs tabular-nums">{notices.length}</span></p>
          {unseen.length > 0 && <button type="button" onClick={() => markSeen(notices.map(signature))} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"><CheckCheck className="h-3.5 w-3.5" /> Tout marquer comme vu</button>}
        </div>
        {notices.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground"><BellOff className="mx-auto mb-2 h-7 w-7 opacity-50" />Rien en attente. Bon travail !</div>
        ) : (
          <ul className="max-h-96 overflow-y-auto">
            {notices.map((n) => {
              const fresh = !seen.includes(signature(n));
              return (
                <li key={n.id} className="border-b last:border-0">
                  <Link href={n.href ?? "/erp"} onClick={() => { markSeen([signature(n)]); onOpenChange(false); }} className="flex gap-3 px-4 py-3 transition-colors hover:bg-muted">
                    <span aria-hidden className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", fresh ? "bg-destructive" : "bg-transparent")} />
                    <span className="min-w-0"><span className={cn("block text-sm", fresh ? "font-bold" : "font-semibold")}>{n.title}</span><span className="block text-xs text-muted-foreground">{n.text}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

/* ─── Favoris et récents ──────────────────────────────────────────────── */

export function FavoritesMenu({ fav, moveFavorite, toggleFavorite, open, onOpenChange }: {
  fav: NavItem[]; moveFavorite: (href: string, d: number) => void; toggleFavorite: (i: NavItem) => void; open: boolean; onOpenChange: (o: boolean) => void;
}) {
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="erp-pill"><Star aria-hidden className={cn("h-4 w-4", fav.length && "fill-highlight text-highlight")} /><span className="hidden 2xl:inline">Favoris</span>{fav.length > 0 && <span className="tabular-nums text-muted-foreground">{fav.length}</span>}</button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">Favoris <DropdownMenuShortcut>G F</DropdownMenuShortcut></DropdownMenuLabel>
        {fav.length === 0 && <p className="px-2 pb-3 pt-1 text-sm text-muted-foreground">Cliquez sur l’étoile d’un écran, dans les menus ou en haut de page, pour l’épingler ici.</p>}
        {fav.map((f, i) => (
          <div key={f.href} className="group flex items-center rounded-sm hover:bg-accent">
            <DropdownMenuItem asChild className="min-w-0 flex-1"><Link href={f.href}><Star className="h-4 w-4 fill-highlight text-highlight" /><span className="min-w-0 flex-1"><span className="block truncate">{f.label}</span><span className="block truncate text-xs text-muted-foreground">{f.hint}</span></span>{i < 9 && <DropdownMenuShortcut>Alt {i + 1}</DropdownMenuShortcut>}</Link></DropdownMenuItem>
            <span className="flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <button type="button" aria-label={`Monter ${f.label}`} disabled={i === 0} onClick={() => moveFavorite(f.href, -1)} className="grid h-7 w-6 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" /></button>
              <button type="button" aria-label={`Retirer ${f.label}`} onClick={() => toggleFavorite(f)} className="grid h-7 w-6 place-items-center text-muted-foreground hover:text-destructive"><StarOff className="h-3.5 w-3.5" /></button>
            </span>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RecentMenu({ recent, clear }: { recent: (NavItem & { at: number })[]; clear: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="erp-pill"><History aria-hidden className="h-4 w-4" /><span className="hidden 2xl:inline">Récents</span></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">Consultés récemment
          {recent.length > 0 && <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground hover:text-destructive"><Trash2 className="h-3 w-3" /> Effacer</button>}
        </DropdownMenuLabel>
        {recent.length === 0 && <p className="px-2 pb-3 pt-1 text-sm text-muted-foreground">Les écrans ouverts apparaîtront ici.</p>}
        {recent.slice(0, 10).map((r) => (
          <DropdownMenuItem key={r.href} asChild><Link href={r.href}><Clock className="h-4 w-4 text-muted-foreground" /><span className="min-w-0 flex-1"><span className="block truncate">{r.label}</span><span className="block truncate text-xs text-muted-foreground">{r.hint}</span></span><span className="text-[11px] text-muted-foreground">{relative(r.at)}</span></Link></DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─── Créer ───────────────────────────────────────────────────────────── */

export function QuickCreate({ actions, open, onOpenChange, fab }: { actions: Quick[]; open: boolean; onOpenChange: (o: boolean) => void; fab?: boolean }) {
  if (actions.length === 0) return null;
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        {fab ? (
          <button type="button" aria-label="Créer" className="no-print fixed bottom-[calc(5.6rem+env(safe-area-inset-bottom))] left-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lift transition-transform active:scale-95">
            <Plus aria-hidden className={cn("h-6 w-6 transition-transform duration-200", open && "rotate-45")} />
          </button>
        ) : (
          <Button className="h-10 gap-2 rounded-xl px-4 font-bold shadow-soft transition-all hover:-translate-y-px hover:shadow-lift"><Plus aria-hidden className="h-4 w-4" />Nouveau<ChevronDown aria-hidden className="h-3.5 w-3.5 opacity-70" /></Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={fab ? "start" : "end"} side={fab ? "top" : "bottom"} className="w-72">
        <DropdownMenuLabel className="flex items-center justify-between">Créer ou démarrer <DropdownMenuShortcut>N</DropdownMenuShortcut></DropdownMenuLabel>
        {actions.map(({ href, label, icon: Icon }) => (
          <DropdownMenuItem key={href} asChild><Link href={href}><span className="grid h-7 w-7 place-items-center rounded-md bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>{label}</Link></DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─── Compte ──────────────────────────────────────────────────────────── */

export function UserMenu({ user, onShortcuts, canAppearance }: { user: { name: string; role: string; email: string }; onShortcuts: () => void; canAppearance: boolean }) {
  const { full, toggle } = useFullscreen();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Mon compte" className="flex shrink-0 items-center gap-2 rounded-xl py-1 pl-1 pr-1.5 transition-colors hover:bg-muted xl:pr-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-primary to-primary/70 text-xs font-extrabold text-primary-foreground ring-2 ring-background shadow-soft">{initials(user.name)}</span>
          <span className="hidden max-w-[10rem] text-left xl:block"><span className="block truncate text-sm font-bold leading-tight">{user.name}</span><span className="block truncate text-[11px] text-muted-foreground">{user.role}</span></span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 font-normal">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">{initials(user.name)}</span>
          <span className="min-w-0"><span className="block truncate font-bold">{user.name}</span><span className="block truncate text-xs text-muted-foreground">{user.email}</span><span className="mt-0.5 inline-block rounded bg-muted px-1.5 text-[10px] font-semibold">{user.role}</span></span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/profil"><UserCog className="h-4 w-4" /> Mon profil et mot de passe</Link></DropdownMenuItem>
        {canAppearance && <DropdownMenuItem asChild><Link href="/erp/parametres/apparence"><Palette className="h-4 w-4" /> Apparence <DropdownMenuShortcut>G A</DropdownMenuShortcut></Link></DropdownMenuItem>}
        <DropdownMenuItem onSelect={onShortcuts}><Keyboard className="h-4 w-4" /> Raccourcis clavier <DropdownMenuShortcut>?</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuItem onSelect={toggle}>{full ? <Minimize2 className="h-4 w-4" /> : <Expand className="h-4 w-4" />} {full ? "Quitter le plein écran" : "Plein écran"} <DropdownMenuShortcut>⇧F</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuSeparator />
        <ThemeMenuItem />
        <InstallButton variant="item" />
        <DropdownMenuSeparator />
        <form action={signOut}><button type="submit" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive hover:bg-destructive/10"><LogOut aria-hidden className="h-4 w-4" /> Déconnexion</button></form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─── Raccourcis ──────────────────────────────────────────────────────── */

export const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["Ctrl", "K"], label: "Rechercher un écran, une action" }, { keys: ["/"], label: "Rechercher" }, { keys: ["N"], label: "Menu « Nouveau »" },
  { keys: ["G", "D"], label: "Tableau de bord" }, { keys: ["G", "F"], label: "Favoris" }, { keys: ["G", "N"], label: "Notifications" },
  { keys: ["G", "P"], label: "Paramètres" }, { keys: ["G", "C"], label: "Comptes et utilisateurs" }, { keys: ["G", "S"], label: "Sauvegardes" },
  { keys: ["G", "A"], label: "Apparence" }, { keys: ["G", "R"], label: "Actualiser les données" }, { keys: ["G", "M"], label: "Médiathèque" },
  { keys: ["G", "B"], label: "Menu en haut ou sur le côté" }, { keys: ["["], label: "Réduire ou déplier la barre latérale" }, { keys: ["Alt", "1…9"], label: "Ouvrir le favori n°" },
  { keys: ["⇧", "F"], label: "Plein écran" }, { keys: ["⇧", "D"], label: "Thème clair ou sombre" }, { keys: ["?"], label: "Afficher cette aide" }, { keys: ["Échap"], label: "Fermer un menu" },
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-primary" /> Raccourcis clavier</DialogTitle>
        <DialogDescription>Ils fonctionnent partout dans la plateforme, sauf pendant une saisie dans un champ.</DialogDescription>
        <ul className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {SHORTCUTS.map((s) => (
            <li key={s.label} className="flex items-center justify-between gap-3 border-b border-dashed py-1.5 text-sm">
              <span className="text-muted-foreground">{s.label}</span>
              <span className="flex shrink-0 gap-1">{s.keys.map((k) => <kbd key={k} className="key-chip text-xs">{k}</kbd>)}</span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/* ─── Progression : chargement de page et lecture ─────────────────────── */

/** Fine barre animée pendant un changement d'écran : elle part au clic sur un lien interne. */
export function RouteProgress() {
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const safety = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      setState("loading");
      clearTimeout(safety.current);
      safety.current = setTimeout(() => setState("idle"), 10_000);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s));
    const t = setTimeout(() => setState("idle"), 450);
    return () => clearTimeout(t);
  }, [pathname]);
  if (state === "idle") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
      <div className={cn("h-full bg-gradient-to-r from-primary via-highlight to-primary shadow-[0_0_10px_hsl(var(--primary))] transition-[width,opacity] ease-out",
        state === "loading" ? "w-[82%] [transition-duration:2500ms]" : "w-full opacity-0 duration-300")} />
    </div>
  );
}

/** Avancement de la lecture, au pied de la barre de navigation. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={bar} aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-primary to-highlight" />;
}

export function BackToTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button type="button" aria-label="Revenir en haut de la page" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn("no-print fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-30 grid h-11 w-11 place-items-center rounded-full border bg-card text-primary shadow-lift transition-all duration-300 hover:-translate-y-0.5 md:bottom-6 md:right-6",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")}>
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}

/* ─── Fil d'Ariane et actions de page ─────────────────────────────────── */

export function Breadcrumbs({ home, here, groups, firstName, isFavorite, toggleFavorite }: {
  home: string; here: { link: { href: string; label: string }; group: ShellGroup } | null; groups: ShellGroup[]; firstName: string;
  isFavorite: (href: string) => boolean; toggleFavorite: (i: NavItem) => void;
}) {
  const pathname = usePathname();
  // Date et salutation calculées dans le navigateur : l'heure du serveur peut différer de celle de l'utilisateur.
  const [today, setToday] = useState("");
  const [greeting, setGreeting] = useState("Bonjour");
  useEffect(() => {
    const now = new Date();
    setToday(now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
    setGreeting(now.getHours() >= 18 ? "Bonsoir" : "Bonjour");
  }, []);
  const atHome = pathname === home;
  const item = here ? { href: here.link.href, label: here.link.label, hint: here.group.title } : null;
  const fav = item ? isFavorite(item.href) : false;
  const siblings = here?.group.links ?? [];
  const deep = here && pathname !== here.link.href;

  return (
    <nav aria-label="Fil d’Ariane" className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
      {atHome ? (
        <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">{greeting}, {firstName}</span>{today && <span className="first-letter:uppercase"> · {today}</span>}</p>
      ) : (
        <ol className="flex min-w-0 flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <li><Link href={home} className="rounded px-1 font-semibold hover:text-foreground">Accueil</Link></li>
          {here?.group.section && <li className="flex items-center gap-1"><span aria-hidden>/</span><span className="px-1">{here.group.section}</span></li>}
          {here && here.group.title !== here.link.label && (
            <li className="flex items-center gap-1"><span aria-hidden>/</span>
              {siblings.length > 1 ? (
                <DropdownMenu>
                  <DropdownMenuTrigger className="inline-flex items-center gap-0.5 rounded px-1 font-semibold hover:bg-muted hover:text-foreground">{here.group.title}<ChevronDown aria-hidden className="h-3.5 w-3.5" /></DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-80 w-64 overflow-y-auto">
                    {siblings.map((l) => <DropdownMenuItem key={l.href} asChild><Link href={l.href} className={cn(l.href === here.link.href && "font-bold text-primary")}>{l.label}</Link></DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : <span className="px-1">{here.group.title}</span>}
            </li>
          )}
          {here && <li className="flex min-w-0 items-center gap-1"><span aria-hidden>/</span>{deep ? <Link href={here.link.href} className="truncate rounded px-1 font-semibold hover:text-foreground">{here.link.label}</Link> : <span aria-current="page" className="truncate px-1 font-bold text-foreground">{here.link.label}</span>}</li>}
          {deep && <li className="flex items-center gap-1"><span aria-hidden>/</span><span aria-current="page" className="px-1 font-bold text-foreground">Fiche</span></li>}
        </ol>
      )}
      <div className="flex items-center gap-0.5">
        {item && (
          <ToolButton label={fav ? "Retirer des favoris" : "Ajouter aux favoris"} onClick={() => { toggleFavorite(item); toast.success(fav ? "Retiré des favoris." : "Ajouté aux favoris."); }} className="h-8 w-8">
            <Star className={cn("h-4 w-4", fav && "fill-highlight text-highlight")} />
          </ToolButton>
        )}
        <ToolButton label="Copier le lien de la page" className="h-8 w-8" onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success("Lien copié."); }}><Link2 className="h-4 w-4" /></ToolButton>
        <ToolButton label="Imprimer" shortcut="Ctrl P" className="h-8 w-8" onClick={() => window.print()}><Printer className="h-4 w-4" /></ToolButton>
      </div>
    </nav>
  );
}

/* ─── Menu mobile : recherche, favoris, sections ──────────────────────── */

export function MobileMenu({ groups, fav, recent, onNavigate, onSearch }: {
  groups: ShellGroup[]; fav: NavItem[]; recent: (NavItem & { at: number })[]; onNavigate: () => void; onSearch: () => void;
}) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [openGroup, setOpenGroup] = useState<string | null>(() => groups.find((g) => g.links.some((l) => pathname.startsWith(l.href) && l.href !== "/erp"))?.title ?? null);
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const filtered = groups.map((g) => ({ ...g, links: g.links.filter((l) => words.every((w) => normalize(`${g.title} ${l.label}`).includes(w))) })).filter((g) => g.links.length);
  let section = "";
  return (
    <div className="flex h-full flex-col">
      <div className="border-b p-3">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtrer le menu…" aria-label="Filtrer le menu" className="h-10 w-full rounded-lg border bg-background pl-9 pr-9 text-sm outline-none focus:border-primary" />
          {query && <button type="button" aria-label="Effacer" onClick={() => setQuery("")} className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted-foreground"><X className="h-4 w-4" /></button>}
        </div>
        <button type="button" onClick={onSearch} className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary hover:bg-accent"><Search className="h-3.5 w-3.5" /> Recherche complète (écrans et actions)</button>
      </div>
      <nav aria-label="Menu" className="no-scrollbar flex-1 overflow-y-auto p-3">
        {!query && fav.length > 0 && (
          <div className="mb-4">
            <p className="mb-1.5 px-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">Favoris</p>
            {fav.map((f) => <Link key={f.href} href={f.href} onClick={onNavigate} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold hover:bg-muted"><Star className="h-4 w-4 fill-highlight text-highlight" />{f.label}</Link>)}
          </div>
        )}
        {!query && recent.length > 0 && (
          <div className="mb-4">
            <p className="mb-1.5 px-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">Récents</p>
            {recent.slice(0, 3).map((r) => <Link key={r.href} href={r.href} onClick={onNavigate} className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted"><Clock className="h-4 w-4 text-muted-foreground" />{r.label}<span className="ml-auto text-[11px] text-muted-foreground">{relative(r.at)}</span></Link>)}
          </div>
        )}
        {filtered.map((g) => {
          const header = g.section !== section ? (section = g.section) : null;
          const single = g.links.length === 1;
          const expanded = !!query || openGroup === g.title;
          return (
            <div key={g.title}>
              {header && <p className="mb-1.5 mt-4 px-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground">{header}</p>}
              {single ? (
                <Link href={g.links[0].href} onClick={onNavigate} aria-current={pathname === g.links[0].href ? "page" : undefined}
                  className={cn("flex min-h-11 items-center rounded-lg px-2 text-[0.95rem] font-semibold", pathname === g.links[0].href ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>{g.title}</Link>
              ) : (
                <>
                  <button type="button" aria-expanded={expanded} onClick={() => setOpenGroup(expanded ? null : g.title)} className="flex min-h-11 w-full items-center justify-between rounded-lg px-2 text-left text-[0.95rem] font-semibold hover:bg-muted">
                    {g.title}<ChevronDown aria-hidden className={cn("h-4 w-4 opacity-50 transition-transform", expanded && "rotate-180")} />
                  </button>
                  {expanded && (
                    <ul className="mb-1 ml-3 border-l-2 border-primary/15 pl-2">
                      {g.links.map((l) => (
                        <li key={l.href}><Link href={l.href} onClick={onNavigate} aria-current={pathname === l.href ? "page" : undefined}
                          className={cn("block rounded-md px-2 py-2 text-sm", pathname === l.href ? "bg-accent font-bold text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{l.label}</Link></li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Aucun écran ne correspond.</p>}
      </nav>
    </div>
  );
}

