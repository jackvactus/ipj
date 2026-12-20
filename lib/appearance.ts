/**
 * Préférences d'apparence de l'ERP, partagées par l'écran Apparence, la barre
 * latérale et le script de démarrage (appliqué avant l'affichage, sans flash).
 */
export const STORAGE_KEY = "gnosis-appearance-v1";
export const BOOT_KEY = "gnosis-appearance-boot";

export type PaletteGroup = "Signature" | "Nature" | "Vives" | "Profondes" | "Terres et neutres";
/** css : palette réglée à la main dans globals.css ; sinon les teintes sont calculées depuis la couleur. */
export type Palette = { id: string; name: string; color: string; group: PaletteGroup; css?: boolean };

export const PALETTES: Palette[] = [
  { id: "gnosis", name: "Bleu GNOSIS", color: "#1764b1", group: "Signature", css: true },
  { id: "teal", name: "Lagune", color: "#087f8c", group: "Signature", css: true },
  { id: "violet", name: "Violet", color: "#7653c8", group: "Signature", css: true },
  { id: "forest", name: "Forêt", color: "#16805d", group: "Nature", css: true },
  { id: "emerald", name: "Émeraude", color: "#047857", group: "Nature" },
  { id: "mint", name: "Menthe", color: "#0f9f7a", group: "Nature" },
  { id: "olive", name: "Olive", color: "#4d7c0f", group: "Nature" },
  { id: "sage", name: "Sauge", color: "#5b7f67", group: "Nature" },
  { id: "baobab", name: "Baobab", color: "#7a5c2e", group: "Nature" },
  { id: "gold", name: "Soleil", color: "#b67a11", group: "Vives", css: true },
  { id: "rose", name: "Corail", color: "#bd4f67", group: "Vives", css: true },
  { id: "tangerine", name: "Mandarine", color: "#ea580c", group: "Vives" },
  { id: "cherry", name: "Cerise", color: "#dc2626", group: "Vives" },
  { id: "raspberry", name: "Framboise", color: "#db2777", group: "Vives" },
  { id: "turquoise", name: "Turquoise", color: "#0891b2", group: "Vives" },
  { id: "sky", name: "Ciel", color: "#0284c7", group: "Vives" },
  { id: "indigo", name: "Indigo", color: "#4f46e5", group: "Profondes" },
  { id: "sapphire", name: "Saphir", color: "#1d4ed8", group: "Profondes" },
  { id: "night", name: "Nuit", color: "#1e3a8a", group: "Profondes" },
  { id: "burgundy", name: "Bordeaux", color: "#9f1239", group: "Profondes" },
  { id: "plum", name: "Prune", color: "#7e22ce", group: "Profondes" },
  { id: "orchid", name: "Orchidée", color: "#c026d3", group: "Profondes" },
  { id: "terracotta", name: "Terre cuite", color: "#b4532a", group: "Terres et neutres" },
  { id: "cocoa", name: "Cacao", color: "#7c4a2d", group: "Terres et neutres" },
  { id: "sand", name: "Sable", color: "#a8833a", group: "Terres et neutres" },
  { id: "steel", name: "Acier", color: "#3b6383", group: "Terres et neutres" },
  { id: "slate", name: "Ardoise", color: "#475569", group: "Terres et neutres" },
  { id: "graphite", name: "Graphite", color: "#3f3f46", group: "Terres et neutres" },
];

export type NavLayout = "top" | "side" | "rail";
export type Preferences = {
  palette: string; custom: string; density: "comfortable" | "compact"; font: "small" | "normal" | "large"; motion: boolean; refresh: "off" | "1" | "5" | "15";
  radius: "sharp" | "soft" | "round"; contrast: boolean; width: "standard" | "wide" | "full"; navIcons: boolean; sticky: boolean;
  nav: NavLayout; readable: boolean; underline: boolean; background: "plain" | "soft" | "pattern"; autoDark: boolean;
};
export const DEFAULTS: Preferences = {
  palette: "gnosis", custom: "#0e7490", density: "comfortable", font: "normal", motion: true, refresh: "off",
  radius: "soft", contrast: false, width: "standard", navIcons: true, sticky: true,
  nav: "top", readable: false, underline: false, background: "plain", autoDark: false,
};

/** #rrggbb → teinte, saturation, luminosité (0-360, 0-100, 0-100). */
export function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

/** Variantes claire et sombre lisibles, quelle que soit la couleur. Les gris restent gris. */
export function paletteVariables(hex: string): Record<string, string> {
  const [h, s] = hexToHsl(hex);
  const sat = s < 25 ? Math.max(s, 10) : Math.max(45, Math.min(s, 90));
  return {
    "--cp-light": `${h} ${sat}% 36%`, "--ca-light": `${h} ${Math.min(sat, 80)}% 94%`, "--caf-light": `${h} ${sat}% 24%`,
    "--cp-dark": `${h} ${Math.min(sat, 80)}% 66%`, "--ca-dark": `${h} ${Math.min(sat, 32)}% 20%`, "--caf-dark": `${h} ${Math.min(Math.max(sat, 20), 80)}% 85%`,
  };
}

/** Teinte douce d'aperçu (fond des pastilles). */
export function softOf(hex: string) {
  const [h, s] = hexToHsl(hex);
  return `hsl(${h} ${Math.min(s, 70)}% 93%)`;
}

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

export function sanitize(stored: Partial<Preferences> | null): Preferences {
  const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);
  return {
    palette: stored?.palette === "custom" || PALETTES.some((item) => item.id === stored?.palette) ? stored!.palette! : DEFAULTS.palette,
    custom: isHex(stored?.custom) ? stored!.custom! : DEFAULTS.custom,
    density: pick(stored?.density, ["comfortable", "compact"], "comfortable"),
    font: pick(stored?.font, ["small", "normal", "large"], "normal"),
    motion: stored?.motion !== false,
    refresh: pick(stored?.refresh, ["off", "1", "5", "15"], "off"),
    radius: pick(stored?.radius, ["sharp", "soft", "round"], "soft"),
    contrast: stored?.contrast === true,
    width: pick(stored?.width, ["standard", "wide", "full"], "standard"),
    navIcons: stored?.navIcons !== false,
    sticky: stored?.sticky !== false,
    nav: pick(stored?.nav, ["top", "side", "rail"], "top"),
    readable: stored?.readable === true,
    underline: stored?.underline === true,
    background: pick(stored?.background, ["plain", "soft", "pattern"], "plain"),
    autoDark: stored?.autoDark === true,
  };
}

/** Attributs de <html> et variables CSS correspondant aux préférences. */
export function resolve(p: Preferences) {
  const preset = PALETTES.find((x) => x.id === p.palette);
  const data: Record<string, string> = {
    palette: preset?.css ? preset.id : "custom", density: p.density, fontSize: p.font, motion: String(p.motion), radius: p.radius,
    contrast: p.contrast ? "high" : "normal", width: p.width, navIcons: String(p.navIcons), sticky: String(p.sticky),
    nav: p.nav, readable: String(p.readable), links: p.underline ? "underline" : "auto", bg: p.background,
  };
  return { data, vars: paletteVariables(preset && !preset.css ? preset.color : p.custom) };
}

export function readPreferences(): Preferences {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    return DEFAULTS;
  }
}

export function applyPreferences(p: Preferences) {
  const root = document.documentElement;
  const { data, vars } = resolve(p);
  Object.assign(root.dataset, data);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  try { localStorage.setItem(BOOT_KEY, JSON.stringify({ data, vars })); } catch { /* stockage plein ou bloqué */ }
}

/** Enregistre et applique une modification, et prévient les autres composants (barre latérale, écran Apparence). */
export function setAppearance(patch: Partial<Preferences>) {
  const next = sanitize({ ...readPreferences(), ...patch });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  applyPreferences(next);
  window.dispatchEvent(new Event("gnosis:appearance"));
  return next;
}

/**
 * Script en ligne exécuté avant l'affichage des pages ERP : il pose les attributs
 * enregistrés (palette, disposition du menu…) pour éviter tout clignotement.
 */
export const APPEARANCE_BOOT = `try{if(location.pathname.indexOf('/erp')===0){var b=JSON.parse(localStorage.getItem('${BOOT_KEY}')||'null');if(b){var r=document.documentElement;for(var k in b.data)r.dataset[k]=b.data[k];for(var v in b.vars)r.style.setProperty(v,b.vars[v]);}}}catch(e){}`;
