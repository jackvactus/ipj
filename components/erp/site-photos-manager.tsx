"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Loader2, Save, Search, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { addSitePhoto, removeSitePhoto, updateSitePhoto } from "@/lib/actions/site";
import { fieldClass } from "@/lib/erp/styles";
import { PHOTO_SLOTS, type PhotoSlot } from "@/lib/ipj";
import { siteLogoUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type AdminSitePhoto = { id: string; slot: string; path: string; alt: string; caption: string; sort: number; active: boolean };

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Dépose une image dans la médiathèque publique du site ; renvoie son chemin, ou null. */
async function uploadImage(file: File): Promise<string | null> {
  if (!TYPES[file.type]) { toast.error(`${file.name} : formats acceptés PNG, JPG ou WebP.`); return null; }
  if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} dépasse 5 Mo : réduisez-la avant de la déposer.`); return null; }
  const base = file.name.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "photo";
  const path = `site/${base}-${Date.now().toString(36)}.${TYPES[file.type]}`;
  const { error } = await createClient().storage.from("site-branding").upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
  if (error) { toast.error(`${file.name} : dépôt refusé.`); return null; }
  return path;
}

const GROUPS: { title: string; text: string; test: (s: PhotoSlot) => boolean }[] = [
  { title: "Pages du site", text: "Les grandes images de l'accueil, de l'Institut, des admissions et des entreprises.", test: (s) => !s.slot.startsWith("formation-") && !s.multiple },
  { title: "Galerie", text: "Toutes les photos de la vie de l'Institut, affichées sur la page Galerie et en aperçu sur l'accueil.", test: (s) => !!s.multiple },
  { title: "Pages des formations", text: "Une image par formation, en tête de sa page et sur sa carte.", test: (s) => s.slot.startsWith("formation-") },
];

/**
 * Emplacements photo du site vitrine. Chaque emplacement montre ce qui est affiché :
 * la photo déposée, ou à défaut le visuel d'origine du site.
 */
export function SitePhotosManager({ photos, media }: { photos: AdminSitePhoto[]; media: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [picking, setPicking] = useState<PhotoSlot | null>(null);
  const [filter, setFilter] = useState("");
  const bySlot = useMemo(() => {
    const map: Record<string, AdminSitePhoto[]> = {};
    for (const p of [...photos].sort((a, b) => a.sort - b.sort)) (map[p.slot] ??= []).push(p);
    return map;
  }, [photos]);
  const filled = PHOTO_SLOTS.filter((s) => bySlot[s.slot]?.some((p) => p.active)).length;

  const run = (action: () => Promise<{ ok: boolean; message: string }>) => start(async () => {
    const res = await action();
    if (res.ok) { toast.success(res.message); router.refresh(); } else toast.error(res.message);
  });

  const move = (list: AdminSitePhoto[], index: number, delta: number) => {
    const other = list[index + delta];
    if (!other) return;
    const current = list[index];
    run(async () => {
      const a = await updateSitePhoto(current.id, { sort: other.sort === current.sort ? Math.max(0, other.sort + delta) : other.sort });
      if (!a.ok) return a;
      return updateSitePhoto(other.id, { sort: current.sort });
    });
  };

  const q = filter.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-gradient-to-r from-primary/10 via-highlight/10 to-transparent p-4 shadow-soft">
        <div className="min-w-0">
          <h2 className="font-bold">Photos du site</h2>
          <p className="text-sm text-muted-foreground">
            {filled} emplacement{filled > 1 ? "s" : ""} sur {PHOTO_SLOTS.length} garni{filled > 1 ? "s" : ""} de vraies photos de l’Institut.
            Tant qu’un emplacement est vide, le site affiche son visuel d’origine.
          </p>
        </div>
        <div className="relative min-w-[220px]">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Chercher un emplacement…" aria-label="Chercher un emplacement" className={cn(fieldClass, "pl-9")} />
        </div>
      </section>

      {GROUPS.map((g) => {
        const slots = PHOTO_SLOTS.filter((s) => g.test(s) && (!q || `${s.label} ${s.hint}`.toLowerCase().includes(q)));
        if (!slots.length) return null;
        return (
          <section key={g.title} aria-label={g.title}>
            <h3 className="font-bold">{g.title}</h3>
            <p className="mb-3 text-sm text-muted-foreground">{g.text}</p>
            <div className={cn("grid gap-4", g.title === "Galerie" ? "" : "sm:grid-cols-2 xl:grid-cols-3")}>
              {slots.map((s) => {
                const list = bySlot[s.slot] ?? [];
                const shown = list.find((p) => p.active);
                return (
                  <article key={s.slot} className="overflow-hidden rounded-xl border bg-card shadow-soft">
                    {!s.multiple && (
                      <div className="relative aspect-[16/9] bg-muted">
                        {shown ? (
                          // eslint-disable-next-line @next/next/no-img-element -- image du stockage public
                          <img src={siteLogoUrl(shown.path) ?? ""} alt={shown.alt} className="absolute inset-0 h-full w-full object-cover" />
                        ) : (
                          <Photo name={s.fallback} alt="" sizes="(min-width: 1280px) 30vw, (min-width: 640px) 50vw, 100vw" />
                        )}
                        <span className={cn("absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold", shown ? "bg-success text-success-foreground" : "bg-background/90 text-muted-foreground")}>
                          {shown ? "Photo de l’Institut" : "Visuel d’origine"}
                        </span>
                      </div>
                    )}
                    <div className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold leading-snug">{s.label}</p>
                          <p className="text-xs text-muted-foreground">{s.hint}</p>
                        </div>
                        <Button size="sm" variant={list.length ? "outline" : "default"} disabled={pending} onClick={() => setPicking(s)} className="shrink-0">
                          <ImagePlus className="h-4 w-4" /> {s.multiple ? "Ajouter" : list.length ? "Remplacer" : "Choisir"}
                        </Button>
                      </div>
                      {list.length > 0 && (
                        <ul className={cn("grid gap-2", s.multiple && "sm:grid-cols-2 lg:grid-cols-3")}>
                          {list.map((p, i) => <PhotoRow key={p.id} photo={p} pending={pending} first={i === 0} last={i === list.length - 1} multiple={!!s.multiple}
                            onMove={(d) => move(list, i, d)} run={run} />)}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {picking && <Picker slot={picking} media={media} onClose={() => setPicking(null)} onDone={() => { setPicking(null); router.refresh(); }} />}
    </div>
  );
}

function PhotoRow({ photo, pending, first, last, multiple, onMove, run }: {
  photo: AdminSitePhoto; pending: boolean; first: boolean; last: boolean; multiple: boolean;
  onMove: (delta: number) => void; run: (action: () => Promise<{ ok: boolean; message: string }>) => void;
}) {
  const [alt, setAlt] = useState(photo.alt);
  const [caption, setCaption] = useState(photo.caption);
  const dirty = alt !== photo.alt || caption !== photo.caption;
  return (
    <li className={cn("rounded-lg border bg-background p-2.5", !photo.active && "opacity-60")}>
      <div className="flex gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- image du stockage public */}
        <img src={siteLogoUrl(photo.path) ?? ""} alt="" className={cn("shrink-0 rounded-md object-cover", multiple ? "h-16 w-24" : "h-12 w-16")} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} aria-label="Description de la photo" placeholder="Description (texte alternatif)" className={cn(fieldClass, "h-8 text-xs")} />
          <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} aria-label="Légende" placeholder="Légende (facultatif)" className={cn(fieldClass, "h-8 text-xs")} />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        {dirty && <Button size="sm" className="h-7 px-2 text-xs" disabled={pending} onClick={() => run(() => updateSitePhoto(photo.id, { alt, caption }))}><Save className="h-3.5 w-3.5" /> Enregistrer</Button>}
        {multiple && <>
          <Button size="sm" variant="ghost" className="h-7 px-2" disabled={pending || first} onClick={() => onMove(-1)} aria-label="Avancer la photo"><ArrowUp className="h-3.5 w-3.5" /></Button>
          <Button size="sm" variant="ghost" className="h-7 px-2" disabled={pending || last} onClick={() => onMove(1)} aria-label="Reculer la photo"><ArrowDown className="h-3.5 w-3.5" /></Button>
        </>}
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={pending} onClick={() => run(() => updateSitePhoto(photo.id, { active: !photo.active }))}>
          {photo.active ? <><EyeOff className="h-3.5 w-3.5" /> Masquer</> : <><Eye className="h-3.5 w-3.5" /> Afficher</>}
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto h-7 px-2 text-destructive hover:text-destructive" disabled={pending} onClick={() => run(() => removeSitePhoto(photo.id))} aria-label="Retirer la photo du site"><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </li>
  );
}

/** Choix d'une image : déjà dans la médiathèque du site, ou déposée à l'instant. */
function Picker({ slot, media, onClose, onDone }: { slot: PhotoSlot; media: string[]; onClose: () => void; onDone: () => void }) {
  const [path, setPath] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [local, setLocal] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const images = [...local, ...media.map((n) => `site/${n}`).filter((p) => !local.includes(p))];

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const added: string[] = [];
    for (const f of Array.from(files)) {
      const p = await uploadImage(f);
      if (p) added.push(p);
    }
    setUploading(false);
    if (input.current) input.current.value = "";
    if (added.length) {
      setLocal((l) => [...added, ...l]);
      setPath(added[0]);
      toast.success(added.length > 1 ? `${added.length} images déposées.` : "Image déposée : décrivez-la puis publiez.");
    }
  };

  const publish = () => start(async () => {
    if (!path) return;
    const res = await addSitePhoto({ slot: slot.slot, path, alt, caption });
    if (res.ok) { toast.success(res.message); onDone(); } else toast.error(res.message);
  });

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="picker-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border bg-card shadow-lift sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b p-4">
          <div>
            <h2 id="picker-title" className="font-bold">{slot.label}</h2>
            <p className="text-sm text-muted-foreground">{slot.hint}</p>
          </div>
          <Button size="sm" variant="ghost" onClick={onClose} aria-label="Fermer"><X className="h-4 w-4" /></Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
          >
            <button type="button" onClick={() => input.current?.click()} disabled={uploading}
              className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-sm font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary">
              {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
              Déposer une photo
              <span className="text-[11px] font-normal">PNG, JPG, WebP · 5 Mo max.</span>
            </button>
            {images.map((p) => (
              <button key={p} type="button" onClick={() => setPath(p)} aria-pressed={path === p}
                className={cn("relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted ring-offset-2 ring-offset-card transition", path === p ? "ring-2 ring-primary" : "hover:opacity-90")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- image du stockage public */}
                <img src={siteLogoUrl(p) ?? ""} alt={p.slice(5)} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              </button>
            ))}
          </div>
          {images.length === 0 && <p className="mt-3 text-center text-sm text-muted-foreground">La médiathèque du site est vide : déposez votre première photo.</p>}
        </div>
        <div className="grid gap-3 border-t bg-muted/30 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-sm font-semibold">Description <span className="font-normal text-muted-foreground">(lue par les lecteurs d’écran)</span>
            <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} placeholder="Ex. : travaux pratiques sur le tour à commande numérique" className={cn(fieldClass, "mt-1")} />
          </label>
          <label className="block text-sm font-semibold">Légende <span className="font-normal text-muted-foreground">(facultatif)</span>
            <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} placeholder="Ex. : promotion 2026, atelier de mécanique" className={cn(fieldClass, "mt-1")} />
          </label>
          <Button disabled={!path || alt.trim().length < 3 || pending} onClick={publish}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Publier</Button>
        </div>
      </div>
    </div>
  );
}
