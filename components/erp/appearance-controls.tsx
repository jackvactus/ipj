"use client";

import {
  BookOpenText, Check, Clock3, Contrast, Download, Eye, Grip, LayoutDashboard, Link2, Maximize, Monitor, Moon, MousePointerClick, Navigation, Paintbrush, PanelLeft, PanelTop, Pipette,
  RotateCcw, Search, Shuffle, Sparkles, Square, Sun, Type, Upload,
} from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  DEFAULTS, PALETTES, STORAGE_KEY, applyPreferences, isHex, readPreferences, sanitize, softOf, type NavLayout, type PaletteGroup, type Preferences,
} from "@/lib/appearance";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Disposition du menu (barre du haut, barre latérale, rail d'icônes), suivie en direct. */
export function useNavLayout(): NavLayout {
  const [nav, setNav] = useState<NavLayout>("top");
  useEffect(() => {
    const sync = () => setNav(readPreferences().nav);
    sync();
    window.addEventListener("gnosis:appearance", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("gnosis:appearance", sync); window.removeEventListener("storage", sync); };
  }, []);
  return nav;
}

export function AppearanceBootstrap() {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  // Mode sombre programmé : sombre de 19 h à 7 h, clair le reste de la journée.
  useEffect(() => {
    const check = () => {
      if (!readPreferences().autoDark) return;
      const h = new Date().getHours();
      const want = h >= 19 || h < 7 ? "dark" : "light";
      if (resolvedTheme && resolvedTheme !== want) setTheme(want);
    };
    check();
    const t = setInterval(check, 60_000);
    window.addEventListener("gnosis:appearance", check);
    return () => { clearInterval(t); window.removeEventListener("gnosis:appearance", check); };
  }, [resolvedTheme, setTheme]);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      const preferences = readPreferences();
      applyPreferences(preferences);
      if (timer) clearInterval(timer);
      const isDashboard = pathname === "/erp" || pathname === "/erp/analytique";
      const minutes = preferences.refresh === "off" ? 0 : Number(preferences.refresh);
      if (isDashboard && minutes > 0) timer = setInterval(() => router.refresh(), minutes * 60_000);
    };
    sync();
    window.addEventListener("gnosis:appearance", sync);
    window.addEventListener("storage", sync);
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener("gnosis:appearance", sync);
      window.removeEventListener("storage", sync);
    };
  }, [pathname, router]);
  return null;
}

/* ─── Petits éléments de formulaire ─────────────────────────────────────── */

function Section({ id, icon: Icon, tone, title, text, children }: { id: string; icon: React.ElementType; tone: string; title: string; text: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="erp-col rounded-2xl border bg-card p-5 shadow-soft sm:p-6" aria-labelledby={id}>
      <div className="flex items-start gap-3">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", tone)}><Icon className="h-5 w-5" aria-hidden /></span>
        <div><h2 id={id} className="text-lg font-bold">{title}</h2><p className="text-sm text-muted-foreground">{text}</p></div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Segmented<T extends string>({ legend, value, options, onChange, mounted, columns }: {
  legend: string; value: T; options: { id: T; label: string; hint?: string }[]; onChange: (v: T) => void; mounted: boolean; columns?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legend}</legend>
      <div className={cn("grid gap-2", columns ?? "grid-cols-2")}>
        {options.map((o) => {
          const on = mounted && value === o.id;
          return (
            <button key={o.id} type="button" onClick={() => onChange(o.id)} aria-pressed={on}
              className={cn("rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-all duration-200 hover:-translate-y-px", on ? "border-primary bg-accent text-accent-foreground shadow-soft" : "bg-background hover:border-primary/40 hover:bg-muted/60")}>
              <span className="flex items-center justify-between gap-2">{o.label}{on && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />}</span>
              {o.hint && <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{o.hint}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Toggle({ label, hint, checked, onChange, icon: Icon }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void; icon: React.ElementType }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3 transition-colors hover:border-primary/40">
      <span className="flex items-start gap-3"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><span><span className="block text-sm font-bold">{label}</span><span className="block text-xs text-muted-foreground">{hint}</span></span></span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span aria-hidden className="h-6 w-11 rounded-full bg-muted-foreground/30 transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring/40" />
        <span aria-hidden className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

/* ─── Écran ─────────────────────────────────────────────────────────────── */

export function AppearanceControls() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [preferences, setPreferences] = useState<Preferences>(DEFAULTS);
  const [mounted, setMounted] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const paletteGroups = useMemo(() => {
    const q = paletteQuery.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const map = new Map<PaletteGroup, typeof PALETTES>();
    for (const p of PALETTES) {
      if (q && !`${p.name} ${p.group} ${p.color}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q)) continue;
      map.set(p.group, [...(map.get(p.group) ?? []), p]);
    }
    return [...map.entries()];
  }, [paletteQuery]);

  useEffect(() => {
    setPreferences(readPreferences());
    setMounted(true);
  }, []);

  const commit = useCallback((next: Preferences) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    applyPreferences(next);
    window.dispatchEvent(new Event("gnosis:appearance"));
  }, []);

  // Hors du rendu : l'événement envoyé met aussi à jour le menu et la barre latérale.
  const save = useCallback((patch: Partial<Preferences>) => {
    const next = sanitize({ ...readPreferences(), ...patch });
    setPreferences(next);
    commit(next);
  }, [commit]);

  const surprise = () => {
    const others = PALETTES.filter((p) => p.id !== preferences.palette);
    const pick = others[Math.floor(Math.random() * others.length)];
    save({ palette: pick.id });
    toast.success(`Palette « ${pick.name} » appliquée.`);
  };

  const reset = () => {
    setPreferences(DEFAULTS);
    commit(DEFAULTS);
    setTheme("system");
    toast.success("Apparence d’origine rétablie.");
  };

  const exportPrefs = () => {
    const blob = new Blob([JSON.stringify({ ...preferences, theme: theme ?? "system" }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "gnosis-apparence.json" });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importPrefs = async (f: File | undefined) => {
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text()) as Partial<Preferences> & { theme?: string };
      const next = sanitize(raw);
      setPreferences(next);
      commit(next);
      if (raw.theme === "light" || raw.theme === "dark" || raw.theme === "system") setTheme(raw.theme);
      toast.success("Préférences importées.");
    } catch {
      toast.error("Ce fichier n’est pas un export d’apparence de la plateforme.");
    } finally {
      if (file.current) file.current.value = "";
    }
  };

  const selectedMode = theme ?? "system";
  const option = "flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-[border-color,background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft";

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-5">
        <Section id="appearance-theme-title" icon={Sun} tone="bg-primary/10 text-primary" title="Mode d’affichage" text="Choisissez une interface claire, sombre ou adaptée à votre appareil.">
          <div className="grid gap-3 sm:grid-cols-3">
            {([
              { id: "light", label: "Clair", icon: Sun, note: "Lumineux et lisible" },
              { id: "dark", label: "Sombre", icon: Moon, note: "Confort en faible lumière" },
              { id: "system", label: "Automatique", icon: Monitor, note: "Suit votre appareil" },
            ] as const).map(({ id, label, icon: Icon, note }) => (
              <button type="button" key={id} onClick={() => setTheme(id)} aria-pressed={mounted && selectedMode === id}
                className={cn(option, "flex-col items-start", mounted && selectedMode === id ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-background")}>
                <span className="flex w-full items-center justify-between"><span className="flex items-center gap-2 font-bold"><Icon className="h-4 w-4 text-primary" aria-hidden />{label}</span>{mounted && selectedMode === id && <Check className="h-4 w-4 text-primary" aria-hidden />}</span>
                <span className="text-xs text-muted-foreground">{note}</span>
              </button>
            ))}
          </div>
          <div className="mt-3"><Toggle icon={Clock3} label="Mode sombre programmé" hint="Sombre automatiquement de 19 h à 7 h, clair en journée." checked={preferences.autoDark} onChange={(autoDark) => save({ autoDark })} /></div>
          <p className="mt-3 text-xs text-muted-foreground">Affichage actif : {mounted ? (resolvedTheme === "dark" ? "sombre" : "clair") : "chargement…"} · raccourci <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">⇧ D</kbd></p>
        </Section>

        <Section id="appearance-colors-title" icon={Sparkles} tone="bg-highlight/20 text-foreground" title="Palette de couleurs" text={`${PALETTES.length} palettes et une couleur libre, appliquées aux menus, boutons, liens et indicateurs.`}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className="relative min-w-[12rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input value={paletteQuery} onChange={(e) => setPaletteQuery(e.target.value)} placeholder={`Rechercher parmi ${PALETTES.length} palettes…`} aria-label="Rechercher une palette"
                className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
            </label>
            <button type="button" onClick={surprise} className="inline-flex h-10 items-center gap-1.5 rounded-xl border bg-background px-3 text-sm font-semibold transition-all hover:-translate-y-px hover:border-primary/40"><Shuffle className="h-4 w-4 text-primary" aria-hidden />Surprenez-moi</button>
          </div>
          <div className="space-y-4">
            {paletteGroups.map(([group, list]) => (
              <div key={group}>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">{group} <span className="font-normal normal-case tracking-normal">· {list.length}</span></p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-4">
                  {list.map((palette) => {
                    const on = mounted && preferences.palette === palette.id;
                    return (
                      <button type="button" key={palette.id} onClick={() => save({ palette: palette.id })} aria-pressed={on} title={palette.color.toUpperCase()}
                        className={cn("group flex min-h-[64px] items-center gap-3 rounded-xl border p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft", on ? "border-primary bg-accent/50 ring-1 ring-primary/30" : "bg-background hover:border-primary/40")}>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-inner" style={{ backgroundColor: softOf(palette.color) }}>
                          <span className="h-5 w-5 rounded-full ring-4 ring-white/80 transition-transform duration-300 group-hover:scale-110" style={{ backgroundColor: palette.color }} />
                        </span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{palette.name}</span><span className="mt-1 flex gap-1"><i className="h-1.5 w-5 rounded-full" style={{ backgroundColor: palette.color }} /><i className="h-1.5 w-5 rounded-full" style={{ backgroundColor: softOf(palette.color) }} /><i className="h-1.5 w-5 rounded-full bg-foreground/15" /></span></span>
                        {on && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {paletteGroups.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Aucune palette ne correspond à « {paletteQuery} ».</p>}
          </div>
          {/* Couleur libre : la teinte est reprise, la luminosité est ajustée pour rester lisible en clair comme en sombre. */}
          <div className={cn("mt-4 flex flex-wrap items-center gap-3 rounded-xl border p-3 transition-colors", mounted && preferences.palette === "custom" ? "border-primary bg-accent/50 ring-1 ring-primary/30" : "bg-background")}>
            <label className="relative grid h-10 w-10 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl shadow-inner ring-1 ring-border" style={{ backgroundColor: preferences.custom }}>
              <Pipette className="h-4 w-4 text-white drop-shadow" aria-hidden />
              <input type="color" value={preferences.custom} onChange={(e) => save({ custom: e.target.value, palette: "custom" })} aria-label="Choisir une couleur personnalisée" className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold">Couleur personnalisée</span><span className="block text-xs text-muted-foreground">Celle de votre établissement, par exemple. Contraste ajusté automatiquement.</span></span>
            <input value={preferences.custom} onChange={(e) => isHex(e.target.value) && save({ custom: e.target.value, palette: "custom" })} aria-label="Code couleur hexadécimal" maxLength={7}
              className="h-9 w-24 rounded-lg border bg-background px-2 font-mono text-sm uppercase outline-none focus:border-primary" />
            <button type="button" onClick={() => save({ palette: "custom" })} className="h-9 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground">Utiliser</button>
          </div>
        </Section>

        <Section id="appearance-nav-title" icon={Navigation} tone="bg-violet-500/10 text-violet-700 dark:text-violet-300" title="Navigation" text="Placez le menu en haut ou sur le côté. Le changement est immédiat, sur grand écran.">
          <div className="grid gap-3 sm:grid-cols-3">
            {([
              { id: "top", label: "Barre du haut", note: "Sections et grands menus déroulants", icon: PanelTop },
              { id: "side", label: "Barre latérale", note: "Tous les écrans listés à gauche", icon: PanelLeft },
              { id: "rail", label: "Latérale réduite", note: "Icônes seules, menus au survol", icon: Grip },
            ] as const).map(({ id, label, note, icon: Icon }) => {
              const on = mounted && preferences.nav === id;
              return (
                <button key={id} type="button" onClick={() => save({ nav: id })} aria-pressed={on}
                  className={cn("group rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft", on ? "border-primary bg-primary/5 ring-1 ring-primary/25" : "bg-background hover:border-primary/40")}>
                  {/* Miniature de la disposition */}
                  <span aria-hidden className="mb-3 flex h-20 overflow-hidden rounded-xl border bg-muted/40">
                    {id !== "top" && <span className={cn("flex flex-col gap-1 border-r bg-card p-1.5", id === "rail" ? "w-5" : "w-14")}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={cn("h-1.5 rounded-full", i === 1 ? "bg-primary" : "bg-foreground/15", id === "rail" && "w-2")} />)}</span>}
                    <span className="flex flex-1 flex-col">
                      <span className="flex h-4 items-center gap-1 border-b bg-card px-1.5"><i className="h-1.5 w-3 rounded-full bg-primary" />{id === "top" && [0, 1, 2, 3].map((i) => <i key={i} className="h-1 w-4 rounded-full bg-foreground/15" />)}</span>
                      <span className="grid flex-1 grid-cols-3 gap-1 p-1.5">{[0, 1, 2].map((i) => <i key={i} className="rounded bg-card shadow-sm" />)}</span>
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-2 font-bold"><span className="flex items-center gap-2"><Icon className="h-4 w-4 text-primary" aria-hidden />{label}</span>{on && <Check className="h-4 w-4 text-primary" aria-hidden />}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{note}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Raccourci : <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">[</kbd> réduit ou déplie la barre latérale. Sur téléphone, le menu reste dans le tiroir et la barre basse.</p>
        </Section>

        <Section id="appearance-layout-title" icon={LayoutDashboard} tone="bg-sky-500/10 text-sky-700 dark:text-sky-300" title="Mise en page" text="Formes, largeur, fond des pages et comportement de la barre.">
          <div className="grid gap-5 md:grid-cols-2">
            <Segmented legend="Arrondis" value={preferences.radius} mounted={mounted} columns="grid-cols-3" onChange={(radius) => save({ radius })}
              options={[{ id: "sharp", label: "Nets", hint: "Angles fins" }, { id: "soft", label: "Doux", hint: "Par défaut" }, { id: "round", label: "Ronds", hint: "Très arrondis" }]} />
            <Segmented legend="Largeur du contenu" value={preferences.width} mounted={mounted} columns="grid-cols-3" onChange={(width) => save({ width })}
              options={[{ id: "standard", label: "Standard", hint: "1400 px" }, { id: "wide", label: "Large", hint: "1700 px" }, { id: "full", label: "Plein", hint: "Tout l’écran" }]} />
            <Segmented legend="Fond des pages" value={preferences.background} mounted={mounted} columns="grid-cols-3" onChange={(background) => save({ background })}
              options={[{ id: "plain", label: "Uni", hint: "Sobre" }, { id: "soft", label: "Dégradé", hint: "Aux couleurs" }, { id: "pattern", label: "Motif", hint: "Points discrets" }]} />
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <Toggle icon={PanelTop} label="Barre de navigation fixe" hint="Elle reste visible pendant le défilement." checked={preferences.sticky} onChange={(sticky) => save({ sticky })} />
            <Toggle icon={Navigation} label="Icônes dans le menu" hint="Masquez-les pour un menu plus sobre." checked={preferences.navIcons} onChange={(navIcons) => save({ navIcons })} />
          </div>
        </Section>

        <Section id="appearance-comfort-title" icon={Type} tone="bg-secondary text-secondary-foreground" title="Confort de lecture" text="Densité, taille des textes, contraste et animations.">
          <div className="grid gap-5 md:grid-cols-2">
            <Segmented legend="Espacement des menus" value={preferences.density} mounted={mounted} onChange={(density) => save({ density })}
              options={[{ id: "comfortable", label: "Confortable" }, { id: "compact", label: "Compact" }]} />
            <Segmented legend="Taille du texte" value={preferences.font} mounted={mounted} columns="grid-cols-3" onChange={(font) => save({ font })}
              options={[{ id: "small", label: "Petite" }, { id: "normal", label: "Normale" }, { id: "large", label: "Grande" }]} />
          </div>
          <div className="mt-5">
            <Segmented legend="Actualisation du tableau de bord" value={preferences.refresh} mounted={mounted} columns="grid-cols-2 sm:grid-cols-4" onChange={(refresh) => save({ refresh })}
              options={[{ id: "off", label: "Désactivée" }, { id: "1", label: "Chaque minute" }, { id: "5", label: "Toutes les 5 min" }, { id: "15", label: "Toutes les 15 min" }]} />
            <p className="mt-2 text-xs text-muted-foreground">S’applique aux tableaux de bord. Laissez cette option désactivée pendant une saisie.</p>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <Toggle icon={Contrast} label="Contraste renforcé" hint="Textes secondaires et bordures plus marqués." checked={preferences.contrast} onChange={(contrast) => save({ contrast })} />
            <Toggle icon={MousePointerClick} label="Animations" hint="Transitions des menus et des cartes." checked={preferences.motion} onChange={(motion) => save({ motion })} />
            <Toggle icon={BookOpenText} label="Police très lisible" hint="Lettres espacées, adaptée à la dyslexie." checked={preferences.readable} onChange={(readable) => save({ readable })} />
            <Toggle icon={Link2} label="Liens soulignés" hint="Repérez les liens sans dépendre de la couleur." checked={preferences.underline} onChange={(underline) => save({ underline })} />
          </div>
        </Section>
      </div>

      {/* L'aperçu ne s'affiche qu'à la demande, dans une fenêtre. */}
      <aside className="space-y-4 xl:self-start">
        <div className="erp-col overflow-hidden rounded-2xl border bg-card p-4 shadow-soft">
          <p className="flex items-center gap-2 text-sm font-bold"><Paintbrush className="h-4 w-4 text-primary" aria-hidden />Aperçu en direct</p>
          <p className="mt-1 text-xs text-muted-foreground">Voyez le rendu de vos réglages sur un menu, des indicateurs et une carte.</p>
          <button type="button" onClick={() => setPreviewOpen(true)} className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/90"><Eye className="h-4 w-4" aria-hidden />Voir l’aperçu</button>
        </div>
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
            <DialogHeader className="border-b bg-gradient-to-r from-muted/50 to-transparent px-4 py-3 text-left">
              <DialogTitle className="flex items-center gap-2 text-sm"><Paintbrush className="h-4 w-4 text-primary" aria-hidden />Aperçu en direct</DialogTitle>
              <DialogDescription className="text-xs">Rendu avec la palette, le thème et le confort de lecture choisis.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 bg-background p-4">
              <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 shadow-sm">
                <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-[10px] font-black text-primary-foreground">G</span>
                <span className="flex flex-1 gap-1 overflow-hidden text-[11px] font-semibold">
                  <span className="rounded-md bg-primary/10 px-2 py-1 text-primary">Accueil</span><span className="px-2 py-1 text-muted-foreground">Scolarité</span><span className="px-2 py-1 text-muted-foreground">Gestion</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[["Étudiants", "1 248"], ["Présence", "96 %"]].map(([l, v]) => (
                  <div key={l} className="relative overflow-hidden rounded-lg border bg-card p-3"><span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary to-primary/10" /><p className="text-[11px] text-muted-foreground">{l}</p><p className="font-display text-lg font-extrabold">{v}</p></div>
                ))}
              </div>
              <div className="rounded-lg border bg-card p-3">
                <p className="text-sm font-bold">Bulletin du 1er trimestre</p>
                <p className="text-xs text-muted-foreground">Texte secondaire pour juger du contraste.</p>
                <div className="mt-3 flex gap-2"><span className="rounded-md bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground">Valider</span><span className="rounded-md border px-3 py-1.5 text-xs font-bold">Annuler</span><span className="ml-auto rounded-full bg-accent px-2 py-1 text-[10px] font-bold text-accent-foreground">Nouveau</span></div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <div className="erp-col rounded-2xl border bg-card p-4 shadow-soft" style={{ ["--i" as string]: 1 }}>
          <p className="text-sm font-bold">Vos préférences</p>
          <p className="mt-1 text-xs text-muted-foreground">Enregistrées automatiquement sur cet appareil. Exportez-les pour les retrouver sur un autre poste.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={exportPrefs} className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-sm font-semibold hover:border-primary/40"><Download className="h-4 w-4" aria-hidden />Exporter</button>
            <button type="button" onClick={() => file.current?.click()} className="inline-flex items-center justify-center gap-1.5 rounded-lg border bg-background px-3 py-2 text-sm font-semibold hover:border-primary/40"><Upload className="h-4 w-4" aria-hidden />Importer</button>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importPrefs(e.target.files?.[0])} />
            <button type="button" onClick={reset} className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10"><RotateCcw className="h-4 w-4" aria-hidden />Rétablir l’apparence d’origine</button>
          </div>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><Square className="h-3 w-3" aria-hidden /><Maximize className="h-3 w-3" aria-hidden />Plein écran : <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">⇧ F</kbd></p>
      </aside>
    </div>
  );
}
