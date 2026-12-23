"use client";

import {
  BedDouble, BookMarked, Building2, Bus, CalendarClock, ClipboardCheck, Coins, FileBadge, FileUp, Gauge, Globe, GraduationCap, HandCoins, HardDriveDownload,
  HeartPulse, Home, Images, Landmark, LayoutDashboard, Megaphone, NotebookPen, Package, PartyPopper, PlugZap, School, Settings, ShieldCheck, Trophy, UserPlus,
  Users, Utensils, type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ErpIcon } from "@/lib/erp/modules";

export const ICONS: Record<ErpIcon, LucideIcon> = {
  dashboard: LayoutDashboard, admissions: ClipboardCheck, students: GraduationCap, pedagogy: NotebookPen, timetable: CalendarClock, attendance: ClipboardCheck,
  grades: Trophy, finance: Coins, hr: Users, payroll: HandCoins, discipline: ShieldCheck, health: HeartPulse, library: BookMarked, transport: Bus,
  boarding: BedDouble, canteen: Utensils, inventory: Package, communication: Megaphone, documents: FileBadge, events: PartyPopper, alumni: Landmark,
  security: ShieldCheck, analytics: Gauge, integrations: PlugZap, settings: Settings, family: Home, teacher: School, platform: Building2, media: Images,
};

export const SECTION_ICONS: Record<string, LucideIcon> = {
  "Scolarité": GraduationCap, "Gestion": Coins, "Vie de l'école": HeartPulse, "Services": Bus, "Relations": Megaphone, "Administration": Settings, "Famille": Home,
};

export type ShellLink = { href: string; label: string; exact?: boolean };
export type ShellGroup = { title: string; icon: ErpIcon; links: ShellLink[]; section: string };
export type ShellNotice = { id: string; title: string; text: string; href?: string };
export type Section = { name: string; icon: LucideIcon; groups: ShellGroup[] };
export type NavItem = { href: string; label: string; hint: string };

export const isActive = (pathname: string, link: ShellLink) => (link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`));

/** Lien le plus précis correspondant à l'adresse : il désigne la page et sa section. */
export function locate(groups: ShellGroup[], pathname: string) {
  let best: { link: ShellLink; group: ShellGroup } | null = null;
  for (const group of groups) for (const link of group.links) {
    if (isActive(pathname, link) && (!best || link.href.length > best.link.href.length)) best = { link, group };
  }
  return best;
}

/** Sections du menu : les groupes sans section deviennent des liens directs. */
export function sectionsOf(groups: ShellGroup[]) {
  const direct = groups.filter((g) => !g.section);
  const sections: Section[] = [];
  for (const g of groups) {
    if (!g.section) continue;
    let s = sections.find((x) => x.name === g.section);
    if (!s) sections.push((s = { name: g.section, icon: SECTION_ICONS[g.section] ?? LayoutDashboard, groups: [] }));
    s.groups.push(g);
  }
  return { direct, sections };
}

/** Créations les plus courantes ; chacune n'apparaît que si la page qui l'héberge est ouverte à la personne. */
export const QUICK_ACTIONS: { label: string; href: string; needs: string; icon: LucideIcon; keywords: string }[] = [
  { label: "Inscrire un étudiant", href: "/erp/scolarite/eleves/nouveau", needs: "/erp/scolarite/eleves", icon: GraduationCap, keywords: "eleve inscription nouveau" },
  { label: "Faire l’appel", href: "/erp/presences/appel", needs: "/erp/presences/appel", icon: ClipboardCheck, keywords: "presence absence appel" },
  { label: "Encaisser un paiement", href: "/erp/finances/encaisser", needs: "/erp/finances/encaisser", icon: Coins, keywords: "paiement caisse recu" },
  { label: "Nouvelle évaluation", href: "/erp/notes/nouvelle", needs: "/erp/notes", icon: Trophy, keywords: "note devoir interrogation" },
  { label: "Nouvelle fiche personnel", href: "/erp/rh/personnel/nouveau", needs: "/erp/rh/personnel", icon: Users, keywords: "employe enseignant rh" },
  { label: "Nouvelle dépense", href: "/erp/finances/depenses/nouveau", needs: "/erp/finances/depenses", icon: HandCoins, keywords: "achat depense facture fournisseur" },
  { label: "Nouvelle circulaire", href: "/erp/communication/circulaires/nouveau", needs: "/erp/communication/circulaires", icon: Megaphone, keywords: "annonce message parents" },
  { label: "Créer un compte utilisateur", href: "/erp/parametres/comptes", needs: "/erp/parametres/comptes", icon: UserPlus, keywords: "utilisateur compte acces invitation" },
  { label: "Importer des données", href: "/erp/parametres/importation", needs: "/erp/parametres/importation", icon: FileUp, keywords: "import csv excel" },
  { label: "Sauvegarder les données", href: "/erp/parametres/sauvegardes", needs: "/erp/parametres/sauvegardes", icon: HardDriveDownload, keywords: "sauvegarde backup dump sql" },
  { label: "Gérer le site public", href: "/erp/parametres/site", needs: "/erp/parametres/site", icon: Globe, keywords: "site vitrine logo bandeau cms" },
];

export const quickActionsFor = (hrefs: Set<string>) => QUICK_ACTIONS.filter((a) => hrefs.has(a.needs));

/* ─── Mémoire locale : favoris, pages récentes, notifications vues ─────── */

type Memory = { fav: NavItem[]; recent: (NavItem & { at: number })[]; seen: string[] };
const EMPTY: Memory = { fav: [], recent: [], seen: [] };
const EVENT = "gnosis:nav-memory";
const keyOf = (scope: string) => `gnosis-nav-v1:${scope}`;

function read(scope: string): Memory {
  try {
    const raw = JSON.parse(localStorage.getItem(keyOf(scope)) ?? "null") as Partial<Memory> | null;
    return { fav: Array.isArray(raw?.fav) ? raw.fav.slice(0, 30) : [], recent: Array.isArray(raw?.recent) ? raw.recent.slice(0, 12) : [], seen: Array.isArray(raw?.seen) ? raw.seen.slice(-200) : [] };
  } catch { return EMPTY; }
}

/** Favoris et récents propres à chaque établissement, partagés entre onglets. */
export function useNavMemory(scope: string) {
  const [memory, setMemory] = useState<Memory>(EMPTY);
  useEffect(() => {
    const sync = () => setMemory(read(scope));
    sync();
    const onStorage = (e: StorageEvent) => { if (e.key === keyOf(scope)) sync(); };
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", onStorage); };
  }, [scope]);

  const update = useCallback((change: (m: Memory) => Memory) => {
    const next = change(read(scope));
    try { localStorage.setItem(keyOf(scope), JSON.stringify(next)); } catch { /* stockage plein ou privé : la mémoire reste en session */ }
    setMemory(next);
    window.dispatchEvent(new Event(EVENT));
  }, [scope]);

  return {
    ...memory,
    isFavorite: (href: string) => memory.fav.some((f) => f.href === href),
    toggleFavorite: (item: NavItem) => update((m) => ({ ...m, fav: m.fav.some((f) => f.href === item.href) ? m.fav.filter((f) => f.href !== item.href) : [...m.fav, item] })),
    moveFavorite: (href: string, delta: number) => update((m) => {
      const i = m.fav.findIndex((f) => f.href === href);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= m.fav.length) return m;
      const fav = [...m.fav];
      [fav[i], fav[j]] = [fav[j], fav[i]];
      return { ...m, fav };
    }),
    visit: (item: NavItem) => update((m) => ({ ...m, recent: [{ ...item, at: Date.now() }, ...m.recent.filter((r) => r.href !== item.href)].slice(0, 12) })),
    clearRecent: () => update((m) => ({ ...m, recent: [] })),
    markSeen: (ids: string[]) => update((m) => ({ ...m, seen: Array.from(new Set([...m.seen, ...ids])).slice(-200) })),
  };
}

export function relative(at: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return "à l’instant";
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "hier" : `il y a ${d} j`;
}

export const normalize = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Vrai si la frappe vise un champ de saisie : les raccourcis à une touche se taisent alors. */
export const typing = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
};
