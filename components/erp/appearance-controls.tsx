"use client";

import { Check, Monitor, Moon, Sparkles, Sun, Type } from "lucide-react";
import { useTheme } from "next-themes";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "gnosis-appearance-v1";
const PALETTES = [
  { id: "gnosis", name: "Bleu GNOSIS", color: "#1764b1", soft: "#e8f1fc" },
  { id: "forest", name: "Forêt", color: "#16805d", soft: "#e6f5ee" },
  { id: "violet", name: "Violet", color: "#7653c8", soft: "#f0ebfb" },
  { id: "gold", name: "Soleil", color: "#b67a11", soft: "#fbf2df" },
  { id: "teal", name: "Lagune", color: "#087f8c", soft: "#e3f4f4" },
  { id: "rose", name: "Corail", color: "#bd4f67", soft: "#faeaf0" },
] as const;

type Preferences = { palette: string; density: "comfortable" | "compact"; font: "small" | "normal" | "large"; motion: boolean; refresh: "off" | "1" | "5" | "15" };
const DEFAULTS: Preferences = { palette: "gnosis", density: "comfortable", font: "normal", motion: true, refresh: "off" };

function applyPreferences(preferences: Preferences) {
  const root = document.documentElement;
  root.dataset.palette = preferences.palette;
  root.dataset.density = preferences.density;
  root.dataset.fontSize = preferences.font;
  root.dataset.motion = String(preferences.motion);
}

function readPreferences(): Preferences {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Preferences> | null;
    return {
      palette: PALETTES.some((item) => item.id === stored?.palette) ? stored!.palette! : DEFAULTS.palette,
      density: stored?.density === "compact" ? "compact" : "comfortable",
      font: stored?.font === "small" || stored?.font === "large" ? stored.font : "normal",
      motion: stored?.motion !== false,
      refresh: stored?.refresh === "1" || stored?.refresh === "5" || stored?.refresh === "15" ? stored.refresh : "off",
    };
  } catch {
    return DEFAULTS;
  }
}

export function AppearanceBootstrap() {
  const router = useRouter();
  const pathname = usePathname();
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
    return () => {
      if (timer) clearInterval(timer);
      window.removeEventListener("gnosis:appearance", sync);
    };
  }, [pathname, router]);
  return null;
}

export function AppearanceControls() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [preferences, setPreferences] = useState<Preferences>(DEFAULTS);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setPreferences(readPreferences());
    setMounted(true);
  }, []);

  const save = useCallback((patch: Partial<Preferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      applyPreferences(next);
      window.dispatchEvent(new Event("gnosis:appearance"));
      return next;
    });
  }, []);

  const selectedMode = theme ?? "system";
  const card = "rounded-2xl border bg-card p-5 shadow-soft sm:p-6";
  const option = "flex min-h-12 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-[border-color,background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft";

  return (
    <div className="space-y-5">
      <section className={card} aria-labelledby="appearance-theme-title">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Sun className="h-5 w-5" aria-hidden /></span>
          <div><h2 id="appearance-theme-title" className="text-lg font-bold">Mode d’affichage</h2><p className="text-sm text-muted-foreground">Choisissez une interface claire, sombre ou adaptée à votre appareil.</p></div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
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
        <p className="mt-3 text-xs text-muted-foreground">Affichage actif : {mounted ? (resolvedTheme === "dark" ? "sombre" : "clair") : "chargement…"}</p>
      </section>

      <section className={card} aria-labelledby="appearance-colors-title">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-highlight/20 text-foreground"><Sparkles className="h-5 w-5" aria-hidden /></span>
          <div><h2 id="appearance-colors-title" className="text-lg font-bold">Palette de couleurs</h2><p className="text-sm text-muted-foreground">La couleur choisie s’applique aux menus, boutons, liens et indicateurs.</p></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {PALETTES.map((palette) => (
            <button type="button" key={palette.id} onClick={() => save({ palette: palette.id })} aria-pressed={mounted && preferences.palette === palette.id}
              className={cn("group flex min-h-[76px] items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft", mounted && preferences.palette === palette.id ? "border-primary bg-accent/50 ring-1 ring-primary/30" : "bg-background hover:border-primary/40")}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-inner" style={{ backgroundColor: palette.soft }}>
                <span className="h-5 w-5 rounded-full ring-4 ring-white/80" style={{ backgroundColor: palette.color }} />
              </span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{palette.name}</span><span className="mt-1 flex gap-1"><i className="h-1.5 w-5 rounded-full" style={{ backgroundColor: palette.color }} /><i className="h-1.5 w-5 rounded-full" style={{ backgroundColor: palette.soft }} /><i className="h-1.5 w-5 rounded-full bg-foreground/15" /></span></span>
              {mounted && preferences.palette === palette.id && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
            </button>
          ))}
        </div>
        <div className="mt-5 overflow-hidden rounded-xl border bg-background p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Aperçu en direct</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
            <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-sm font-black text-primary-foreground">G</span><span><span className="block text-sm font-bold">Tableau de bord</span><span className="block text-xs text-muted-foreground">Votre espace de gestion</span></span></div>
            <span className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">Action principale</span>
          </div>
        </div>
      </section>

      <section className={card} aria-labelledby="appearance-comfort-title">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground"><Type className="h-5 w-5" aria-hidden /></span>
          <div><h2 id="appearance-comfort-title" className="text-lg font-bold">Confort de lecture</h2><p className="text-sm text-muted-foreground">Ajustez la densité de l’interface et la taille des textes.</p></div>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <fieldset><legend className="mb-2 text-sm font-bold">Espacement des menus</legend><div className="grid grid-cols-2 gap-2">
            {([{ id: "comfortable", label: "Confortable" }, { id: "compact", label: "Compact" }] as const).map((item) => <button key={item.id} type="button" onClick={() => save({ density: item.id })} aria-pressed={mounted && preferences.density === item.id} className={cn("rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors", mounted && preferences.density === item.id ? "border-primary bg-accent text-accent-foreground" : "bg-background hover:bg-muted")}>{item.label}</button>)}
          </div></fieldset>
          <fieldset><legend className="mb-2 text-sm font-bold">Taille du texte</legend><div className="grid grid-cols-3 gap-2">
            {([{ id: "small", label: "Petite" }, { id: "normal", label: "Normale" }, { id: "large", label: "Grande" }] as const).map((item) => <button key={item.id} type="button" onClick={() => save({ font: item.id })} aria-pressed={mounted && preferences.font === item.id} className={cn("rounded-lg border px-2 py-2.5 text-sm font-semibold transition-colors", mounted && preferences.font === item.id ? "border-primary bg-accent text-accent-foreground" : "bg-background hover:bg-muted")}>{item.label}</button>)}
          </div></fieldset>
        </div>
        <fieldset className="mt-5"><legend className="mb-2 text-sm font-bold">Actualisation du tableau de bord</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {([{ id: "off", label: "Désactivée" }, { id: "1", label: "Chaque minute" }, { id: "5", label: "Toutes les 5 min" }, { id: "15", label: "Toutes les 15 min" }] as const).map((item) => <button key={item.id} type="button" onClick={() => save({ refresh: item.id })} aria-pressed={mounted && preferences.refresh === item.id} className={cn("rounded-lg border px-2 py-2.5 text-xs font-semibold transition-colors sm:text-sm", mounted && preferences.refresh === item.id ? "border-primary bg-accent text-accent-foreground" : "bg-background hover:bg-muted")}>{item.label}</button>)}
        </div><p className="mt-2 text-xs text-muted-foreground">S’applique aux tableaux de bord. Laissez cette option désactivée pendant une saisie.</p></fieldset>
        <label className="mt-5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3">
          <span><span className="block text-sm font-bold">Animations discrètes</span><span className="block text-xs text-muted-foreground">Désactivez les transitions décoratives si vous le souhaitez.</span></span>
          <input type="checkbox" checked={preferences.motion} onChange={(event) => save({ motion: event.target.checked })} className="h-5 w-5 accent-primary" />
        </label>
      </section>
      <p className="text-center text-xs text-muted-foreground">Vos préférences sont enregistrées automatiquement sur cet appareil.</p>
    </div>
  );
}
