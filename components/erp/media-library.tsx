"use client";

import {
  ChevronLeft, ChevronRight, Copy, Download, File, FileAudio, FileImage, FileText, FileVideo, Folder, FolderInput, FolderPlus, Grid3x3, HardDrive,
  List, Loader2, Pencil, Search, Star, Trash2, Upload, X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteMedia, registerMedia, shareMedia, updateMedia } from "@/lib/actions/mediatheque";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type MediaAsset = {
  id: string; name: string; folder: string; path: string; mime: string; kind: "image" | "video" | "audio" | "document"; size: number;
  tags: string[]; description: string | null; favorite: boolean; created_at: string; url: string | null;
};

const QUOTA = 2 * 1024 ** 3; // 2 Go indicatifs par établissement
const MAX = 50 * 1024 ** 2;
const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,audio/mpeg,audio/ogg,audio/wav,audio/webm,application/pdf,text/plain,text/csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx";
const KINDS = [
  { id: "all", label: "Tout", icon: HardDrive, tone: "" },
  { id: "image", label: "Images", icon: FileImage, tone: "text-sky-600 dark:text-sky-300" },
  { id: "video", label: "Vidéos", icon: FileVideo, tone: "text-violet-600 dark:text-violet-300" },
  { id: "audio", label: "Sons", icon: FileAudio, tone: "text-amber-600 dark:text-amber-300" },
  { id: "document", label: "Documents", icon: FileText, tone: "text-emerald-600 dark:text-emerald-300" },
  { id: "favorite", label: "Favoris", icon: Star, tone: "text-highlight" },
] as const;
type Kind = (typeof KINDS)[number]["id"];
type Sort = "recent" | "name" | "size";

export const bytes = (n: number) => (n < 1024 ? `${n} o` : n < 1024 ** 2 ? `${(n / 1024).toFixed(0)} Ko` : n < 1024 ** 3 ? `${(n / 1024 ** 2).toFixed(1)} Mo` : `${(n / 1024 ** 3).toFixed(2)} Go`);
const safe = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(-120) || "fichier";
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const iconOf = (kind: string) => KINDS.find((k) => k.id === kind) ?? KINDS[4];

function Thumb({ a, large }: { a: MediaAsset; large?: boolean }) {
  const k = iconOf(a.kind);
  // Aperçus signés et temporaires : l'optimiseur d'images ne s'applique pas.
  // eslint-disable-next-line @next/next/no-img-element
  if (a.kind === "image" && a.url) return <img src={a.url} alt={a.description || a.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />;
  if (a.kind === "video" && a.url && large) return <video src={a.url} muted preload="metadata" className="h-full w-full object-cover" />;
  return <span className={cn("grid h-full w-full place-items-center bg-gradient-to-br from-muted to-muted/40", k.tone)}><k.icon className={large ? "h-10 w-10" : "h-5 w-5"} aria-hidden /></span>;
}

export function MediaLibrary({ assets, establishmentId, canManage }: { assets: MediaAsset[]; establishmentId: string; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<Kind>("all");
  const [folder, setFolder] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<number | null>(null);
  const [editing, setEditing] = useState<MediaAsset | null>(null);
  const [moving, setMoving] = useState(false);
  const [uploads, setUploads] = useState<{ name: string; state: "wait" | "ok" | "error" }[]>([]);
  const [drag, setDrag] = useState(false);
  const [target, setTarget] = useState("Général");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { const v = localStorage.getItem("gnosis-media-view"); if (v === "list" || v === "grid") setView(v); }, []);
  const switchView = (v: "grid" | "list") => { setView(v); localStorage.setItem("gnosis-media-view", v); };

  const folders = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of assets) m.set(a.folder, (m.get(a.folder) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "fr"));
  }, [assets]);
  const used = assets.reduce((s, a) => s + a.size, 0);
  const counts = useMemo(() => Object.fromEntries(KINDS.map((k) => [k.id, assets.filter((a) => (k.id === "all" ? true : k.id === "favorite" ? a.favorite : a.kind === k.id)).length])), [assets]);

  const list = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const out = assets.filter((a) => (kind === "all" || (kind === "favorite" ? a.favorite : a.kind === kind)) && (!folder || a.folder === folder)
      && words.every((w) => fold(`${a.name} ${a.folder} ${a.tags.join(" ")} ${a.description ?? ""}`).includes(w)));
    return out.sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name, "fr") : sort === "size" ? b.size - a.size : b.created_at.localeCompare(a.created_at)));
  }, [assets, kind, folder, query, sort]);

  // Lecteur : flèches pour naviguer, Échap pour fermer.
  useEffect(() => {
    if (preview === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setPreview((i) => (i === null ? i : (i + 1) % list.length));
      if (e.key === "ArrowLeft") setPreview((i) => (i === null ? i : (i - 1 + list.length) % list.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview, list.length]);

  const upload = async (files: FileList | File[] | null) => {
    if (!files || !canManage) return;
    const all = Array.from(files);
    const ok = all.filter((f) => f.size <= MAX);
    if (ok.length < all.length) toast.error(`${all.length - ok.length} fichier(s) dépassent 50 Mo et sont ignorés.`);
    if (!ok.length) return;
    const dest = (folder ?? target).trim() || "Général";
    setUploads(ok.map((f) => ({ name: f.name, state: "wait" })));
    const storage = createClient().storage.from("mediatheque");
    const done: { name: string; path: string; mime: string; size: number; folder: string }[] = [];
    for (const [i, f] of ok.entries()) {
      const path = `${establishmentId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}-${safe(f.name)}`;
      const { error } = await storage.upload(path, f, { contentType: f.type || "application/octet-stream", upsert: false });
      setUploads((u) => u.map((x, j) => (j === i ? { ...x, state: error ? "error" : "ok" } : x)));
      if (!error) done.push({ name: f.name.slice(0, 200), path, mime: f.type || "application/octet-stream", size: f.size, folder: dest });
    }
    if (done.length) {
      for (let i = 0; i < done.length; i += 50) {
        const r = await registerMedia(done.slice(i, i + 50));
        (r.ok ? toast.success : toast.error)(r.message);
      }
      router.refresh();
    } else toast.error("Aucun fichier n’a pu être déposé : vérifiez le format et vos droits.");
    setTimeout(() => setUploads([]), 2500);
    if (input.current) input.current.value = "";
  };

  const run = (p: Promise<{ ok: boolean; message: string }>, after?: () => void) => start(async () => {
    const r = await p;
    (r.ok ? toast.success : toast.error)(r.message);
    if (r.ok) { after?.(); router.refresh(); }
  });
  const share = async (a: MediaAsset) => {
    const r = await shareMedia(a.path);
    if (r.ok && r.url) { await navigator.clipboard.writeText(r.url).catch(() => undefined); toast.success(r.message); } else toast.error(r.message);
  };
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const ids = [...selected];
  const current = preview === null ? null : list[preview];

  return (
    <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      {/* Dossiers et stockage */}
      <aside className="order-2 space-y-4 lg:order-none">
        <div className="rounded-2xl border bg-card p-3 shadow-soft">
          <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Dossiers</p>
          <button type="button" onClick={() => setFolder(null)} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold transition-colors", !folder ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>
            <HardDrive className="h-4 w-4" aria-hidden /> Tous les fichiers <span className="ml-auto text-xs text-muted-foreground">{assets.length}</span>
          </button>
          {folders.map(([name, n]) => (
            <button key={name} type="button" onClick={() => setFolder(name)} className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm transition-colors", folder === name ? "bg-accent font-semibold text-accent-foreground" : "hover:bg-muted")}>
              <Folder className="h-4 w-4 text-primary" aria-hidden /><span className="truncate">{name}</span><span className="ml-auto text-xs text-muted-foreground">{n}</span>
            </button>
          ))}
          {canManage && (
            <label className="mt-2 flex items-center gap-2 rounded-lg border border-dashed px-2 py-1.5">
              <FolderPlus className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <input value={target} onChange={(e) => setTarget(e.target.value.slice(0, 60))} placeholder="Dossier de dépôt" aria-label="Dossier où déposer les nouveaux fichiers"
                className="w-full bg-transparent text-sm outline-none" />
            </label>
          )}
        </div>
        <div className="rounded-2xl border bg-card p-4 shadow-soft">
          <p className="flex items-center justify-between text-sm font-bold">Stockage <span className="font-mono text-xs text-muted-foreground">{bytes(used)} / 2 Go</span></p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-primary to-highlight transition-[width] duration-700" style={{ width: `${Math.min(100, (used / QUOTA) * 100)}%` }} /></div>
          <ul className="mt-3 space-y-1.5 text-xs">
            {KINDS.slice(1, 5).map((k) => (
              <li key={k.id} className="flex items-center gap-2"><k.icon className={cn("h-3.5 w-3.5", k.tone)} aria-hidden />{k.label}<span className="ml-auto text-muted-foreground">{bytes(assets.filter((a) => a.kind === k.id).reduce((s, a) => s + a.size, 0))}</span></li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="order-1 min-w-0 space-y-4 lg:order-none">
        {/* Dépôt par glisser-déposer */}
        {canManage && (
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
            className={cn("flex flex-wrap items-center gap-3 rounded-2xl border-2 border-dashed p-4 transition-all sm:gap-4 sm:p-5", drag ? "scale-[1.01] border-primary bg-primary/5" : "border-border bg-card")}>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-soft"><Upload className="h-5 w-5" aria-hidden /></span>
            <div className="min-w-[12rem] flex-1">
              <p className="font-bold"><span className="hidden sm:inline">Glissez vos fichiers ici</span><span className="sm:hidden">Ajouter des fichiers</span></p>
              <p className="text-xs text-muted-foreground">Images, vidéos, sons, PDF et documents Office · 50 Mo par fichier · dossier « {(folder ?? target) || "Général"} »</p>
            </div>
            <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={(e) => upload(e.target.files)} />
            <Button className="w-full sm:w-auto" onClick={() => input.current?.click()} disabled={uploads.some((u) => u.state === "wait")}><Upload className="h-4 w-4" aria-hidden /> Choisir des fichiers</Button>
            {uploads.length > 0 && (
              <ul className="w-full space-y-1 text-xs">
                {uploads.map((u, i) => (
                  <li key={i} className="flex items-center gap-2">
                    {u.state === "wait" ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : u.state === "ok" ? <span className="h-2 w-2 rounded-full bg-emerald-500" /> : <span className="h-2 w-2 rounded-full bg-destructive" />}
                    <span className="truncate">{u.name}</span><span className="ml-auto text-muted-foreground">{u.state === "wait" ? "envoi…" : u.state === "ok" ? "déposé" : "refusé"}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Filtres */}
        <div className="flex flex-wrap items-center gap-2">
          {KINDS.map((k) => (
            <button key={k.id} type="button" onClick={() => setKind(k.id)} aria-pressed={kind === k.id}
              className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-all hover:-translate-y-px", kind === k.id ? "border-primary bg-primary text-primary-foreground shadow-soft" : "bg-card hover:border-primary/40")}>
              <k.icon className={cn("h-4 w-4", kind !== k.id && k.tone)} aria-hidden />{k.label}<span className={cn("rounded-full px-1.5 text-[11px]", kind === k.id ? "bg-white/20" : "bg-muted")}>{counts[k.id]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-0 basis-full flex-1 sm:basis-auto sm:min-w-[14rem]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un nom, un dossier, un mot-clé…" aria-label="Rechercher dans la médiathèque"
              className="h-10 w-full rounded-xl border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Trier" className="h-10 rounded-xl border bg-card px-3 text-sm">
            <option value="recent">Plus récents</option><option value="name">Nom</option><option value="size">Taille</option>
          </select>
          <div className="flex rounded-xl border bg-card p-0.5">
            <button type="button" onClick={() => switchView("grid")} aria-pressed={view === "grid"} aria-label="Vue en grille" className={cn("grid h-9 w-9 place-items-center rounded-lg", view === "grid" && "bg-accent text-accent-foreground")}><Grid3x3 className="h-4 w-4" /></button>
            <button type="button" onClick={() => switchView("list")} aria-pressed={view === "list"} aria-label="Vue en liste" className={cn("grid h-9 w-9 place-items-center rounded-lg", view === "list" && "bg-accent text-accent-foreground")}><List className="h-4 w-4" /></button>
          </div>
        </div>

        {/* Actions groupées */}
        {canManage && selected.size > 0 && (
          <div className="sticky top-[calc(var(--erp-header,6rem)+0.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-xl border bg-popover p-2 shadow-soft">
            <span className="px-2 text-sm font-bold">{selected.size} sélectionné{selected.size > 1 ? "s" : ""}</span>
            <Button size="sm" variant="outline" onClick={() => setMoving(true)}><FolderInput className="h-4 w-4" /> Déplacer</Button>
            <Button size="sm" variant="outline" onClick={() => run(updateMedia(ids, { favorite: true }))}><Star className="h-4 w-4" /> Favoris</Button>
            <Button size="sm" variant="destructive" disabled={pending} onClick={() => { if (confirm(`Supprimer définitivement ${selected.size} fichier(s) ?`)) run(deleteMedia(ids), () => setSelected(new Set())); }}><Trash2 className="h-4 w-4" /> Supprimer</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set(list.map((a) => a.id)))}>Tout sélectionner</Button>
            <button type="button" onClick={() => setSelected(new Set())} aria-label="Annuler la sélection" className="ml-auto grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><X className="h-4 w-4" /></button>
          </div>
        )}

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
            <File className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
            <p className="mt-2 font-bold">{assets.length ? "Aucun fichier ne correspond" : "La médiathèque est vide"}</p>
            <p className="text-sm text-muted-foreground">{assets.length ? "Modifiez la recherche ou les filtres." : canManage ? "Déposez les premières photos de l’établissement." : "Les fichiers déposés par la direction apparaîtront ici."}</p>
          </div>
        ) : view === "grid" ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {list.map((a, i) => (
              <li key={a.id} className={cn("erp-col group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft", selected.has(a.id) && "ring-2 ring-primary")} style={{ ["--i" as string]: Math.min(i, 12) }}>
                <button type="button" onClick={() => setPreview(i)} className="block aspect-[4/3] w-full overflow-hidden" aria-label={`Ouvrir ${a.name}`}><Thumb a={a} large /></button>
                {canManage && (
                  <input type="checkbox" checked={selected.has(a.id)} onChange={() => toggle(a.id)} aria-label={`Sélectionner ${a.name}`}
                    className={cn("absolute left-2 top-2 h-5 w-5 cursor-pointer accent-[hsl(var(--primary))] transition-opacity", selected.size ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100")} />
                )}
                {a.favorite && <Star className="absolute right-2 top-2 h-5 w-5 fill-highlight text-highlight drop-shadow" aria-label="Favori" />}
                <div className="p-3">
                  <p className="truncate text-sm font-bold" title={a.name}>{a.name}</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Folder className="h-3 w-3" aria-hidden />{a.folder} · {bytes(a.size)}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground"><tr>{canManage && <th className="w-10 px-3 py-2" />}<th className="px-3 py-2">Nom</th><th className="hidden px-3 py-2 md:table-cell">Dossier</th><th className="hidden px-3 py-2 sm:table-cell">Taille</th><th className="hidden px-3 py-2 lg:table-cell">Ajouté le</th><th className="px-3 py-2" /></tr></thead>
              <tbody>
                {list.map((a, i) => (
                  <tr key={a.id} className={cn("border-t transition-colors hover:bg-muted/40", selected.has(a.id) && "bg-accent/40")}>
                    {canManage && <td className="px-3"><input type="checkbox" checked={selected.has(a.id)} onChange={() => toggle(a.id)} aria-label={`Sélectionner ${a.name}`} className="h-4 w-4 accent-[hsl(var(--primary))]" /></td>}
                    <td className="px-3 py-2"><button type="button" onClick={() => setPreview(i)} className="group flex items-center gap-3 text-left"><span className="block h-10 w-10 shrink-0 overflow-hidden rounded-lg"><Thumb a={a} /></span><span className="truncate font-semibold group-hover:text-primary">{a.name}</span>{a.favorite && <Star className="h-3.5 w-3.5 fill-highlight text-highlight" aria-hidden />}</button></td>
                    <td className="hidden px-3 text-muted-foreground md:table-cell">{a.folder}</td>
                    <td className="hidden px-3 font-mono text-xs sm:table-cell">{bytes(a.size)}</td>
                    <td className="hidden px-3 text-muted-foreground lg:table-cell">{new Date(a.created_at).toLocaleDateString("fr-FR")}</td>
                    <td className="px-3 text-right"><button type="button" onClick={() => share(a)} aria-label={`Copier un lien vers ${a.name}`} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted"><Copy className="h-4 w-4" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Lecteur plein écran */}
      <Dialog open={current !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-5xl gap-0 overflow-hidden p-0">
          {current && (
            <>
              <div className="relative grid min-h-[50vh] place-items-center bg-black/90">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {current.kind === "image" && current.url && <img src={current.url} alt={current.description || current.name} className="max-h-[70vh] w-auto object-contain" />}
                {current.kind === "video" && current.url && <video src={current.url} controls autoPlay className="max-h-[70vh] w-full" />}
                {current.kind === "audio" && current.url && <audio src={current.url} controls autoPlay className="w-4/5" />}
                {current.kind === "document" && current.url && (current.mime === "application/pdf"
                  ? <iframe src={current.url} title={current.name} className="h-[70vh] w-full bg-white" />
                  : <div className="text-center text-white"><FileText className="mx-auto h-14 w-14 opacity-80" aria-hidden /><p className="mt-3 text-sm opacity-80">Aperçu indisponible pour ce format.</p></div>)}
                {list.length > 1 && (
                  <>
                    <button type="button" onClick={() => setPreview((preview! - 1 + list.length) % list.length)} aria-label="Fichier précédent" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"><ChevronLeft className="h-5 w-5" /></button>
                    <button type="button" onClick={() => setPreview((preview! + 1) % list.length)} aria-label="Fichier suivant" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30"><ChevronRight className="h-5 w-5" /></button>
                  </>
                )}
                <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-xs text-white backdrop-blur">{preview! + 1} / {list.length}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <DialogTitle className="truncate text-base">{current.name}</DialogTitle>
                  <DialogDescription className="text-xs">{current.folder} · {bytes(current.size)} · {new Date(current.created_at).toLocaleString("fr-FR")}{current.tags.length ? ` · #${current.tags.join(" #")}` : ""}</DialogDescription>
                  {current.description && <p className="mt-1 text-sm text-muted-foreground">{current.description}</p>}
                </div>
                <Button size="sm" variant="outline" onClick={() => share(current)}><Copy className="h-4 w-4" /> Copier le lien</Button>
                {current.url && <Button size="sm" variant="outline" asChild><a href={current.url} download={current.name}><Download className="h-4 w-4" /> Télécharger</a></Button>}
                {canManage && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => run(updateMedia([current.id], { favorite: !current.favorite }))}><Star className={cn("h-4 w-4", current.favorite && "fill-highlight text-highlight")} /> {current.favorite ? "Retirer" : "Favori"}</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(current)}><Pencil className="h-4 w-4" /> Modifier</Button>
                    <Button size="sm" variant="destructive" disabled={pending} onClick={() => { if (confirm(`Supprimer « ${current.name} » ?`)) run(deleteMedia([current.id]), () => setPreview(null)); }}><Trash2 className="h-4 w-4" /></Button>
                  </>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <EditDialog asset={editing} folders={folders.map(([n]) => n)} onClose={() => setEditing(null)} onSave={(patch) => editing && run(updateMedia([editing.id], patch), () => setEditing(null))} pending={pending} />
      <MoveDialog open={moving} folders={folders.map(([n]) => n)} onClose={() => setMoving(false)} pending={pending}
        onMove={(to) => run(updateMedia(ids, { folder: to }), () => { setMoving(false); setSelected(new Set()); })} />
    </div>
  );
}

function EditDialog({ asset, folders, onClose, onSave, pending }: {
  asset: MediaAsset | null; folders: string[]; onClose: () => void; pending: boolean;
  onSave: (p: { name: string; folder: string; tags: string[]; description: string | null }) => void;
}) {
  const [name, setName] = useState(""); const [folder, setFolder] = useState(""); const [tags, setTags] = useState(""); const [description, setDescription] = useState("");
  useEffect(() => { if (asset) { setName(asset.name); setFolder(asset.folder); setTags(asset.tags.join(", ")); setDescription(asset.description ?? ""); } }, [asset]);
  const field = "mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary";
  return (
    <Dialog open={!!asset} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Modifier le fichier</DialogTitle><DialogDescription>Nom, dossier, mots-clés et légende (texte alternatif des images).</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <label className="block text-sm font-semibold">Nom<input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} className={field} /></label>
          <label className="block text-sm font-semibold">Dossier<input value={folder} onChange={(e) => setFolder(e.target.value)} maxLength={60} list="media-folders" className={field} /></label>
          <datalist id="media-folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
          <label className="block text-sm font-semibold">Mots-clés <span className="font-normal text-muted-foreground">(séparés par des virgules)</span><input value={tags} onChange={(e) => setTags(e.target.value)} className={field} /></label>
          <label className="block text-sm font-semibold">Légende<textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-primary" /></label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button disabled={pending} onClick={() => onSave({ name, folder, tags: [...new Set(tags.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 20), description: description.trim() || null })}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MoveDialog({ open, folders, onClose, onMove, pending }: { open: boolean; folders: string[]; onClose: () => void; onMove: (to: string) => void; pending: boolean }) {
  const [to, setTo] = useState("");
  useEffect(() => { if (open) setTo(""); }, [open]);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Déplacer vers un dossier</DialogTitle><DialogDescription>Choisissez un dossier existant ou saisissez un nouveau nom.</DialogDescription></DialogHeader>
        <div className="flex flex-wrap gap-2">{folders.map((f) => <button key={f} type="button" onClick={() => setTo(f)} className={cn("rounded-full border px-3 py-1 text-sm", to === f ? "border-primary bg-accent" : "hover:bg-muted")}>{f}</button>)}</div>
        <input value={to} onChange={(e) => setTo(e.target.value)} maxLength={60} placeholder="Nouveau dossier" aria-label="Nom du dossier" className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary" />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
          <Button disabled={pending || !to.trim()} onClick={() => onMove(to.trim())}>Déplacer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

