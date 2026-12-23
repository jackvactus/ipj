"use client";

import {
  Check, Copy, ExternalLink, FileImage, Globe, Image as ImageIcon, Inbox, Loader2, Lock, LockOpen, Mail, Megaphone, RotateCcw, Search, Send,
  Trash2, Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { SettingsForm } from "@/components/admin/settings-form";
import { OnlineCoursesManager, type AdminOnlineCourse } from "@/components/erp/online-courses-manager";
import { SitePhotosManager, type AdminSitePhoto } from "@/components/erp/site-photos-manager";
import { Status } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { markContactHandled, saveSiteContent, setRegistrations } from "@/lib/actions/site";
import { fieldClass } from "@/lib/erp/styles";
import { HOME_HERO } from "@/lib/ipj";
import { SITE } from "@/lib/site";
import { dayTime } from "@/lib/erp/format";
import type { SiteContent, SiteSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type ContactMessage = { id: string; name: string; email: string; subject: string; message: string; handled: boolean; created_at: string };
export type SiteChange = { id: number; at: string; by: string; title: string };
export type MediaFile = { name: string; size: number; type: string; at: string | null };

const TABS = [
  { id: "apercu", label: "Vue d’ensemble" }, { id: "identite", label: "Identité" }, { id: "accueil", label: "Page d’accueil" },
  { id: "photos", label: "Photos du site" }, { id: "cours", label: "Cours en ligne" },
  { id: "bandeau", label: "Bandeau et référencement" }, { id: "medias", label: "Médiathèque" }, { id: "messages", label: "Messages" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const TONES: Record<SiteContent["banner_tone"], { label: string; cls: string }> = {
  info: { label: "Information", cls: "bg-primary text-primary-foreground" },
  success: { label: "Bonne nouvelle", cls: "bg-success text-success-foreground" },
  warning: { label: "Attention", cls: "bg-warning text-warning-foreground" },
  highlight: { label: "Mise en avant", cls: "bg-highlight text-highlight-foreground" },
};

const DEFAULTS = HOME_HERO;

const bytes = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} Mo` : `${Math.max(1, Math.round(n / 1024))} Ko`);
const publicUrl = (name: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "")}/storage/v1/object/public/site-branding/site/${encodeURIComponent(name)}`;

function Field({ label, value, max, onChange, area, placeholder, hint }: {
  label: string; value: string; max: number; onChange: (v: string) => void; area?: boolean; placeholder?: string; hint?: string;
}) {
  const over = value.length > max;
  return (
    <label className="block text-sm font-semibold">
      <span className="flex items-baseline justify-between gap-2">{label}<span className={cn("text-xs font-normal tabular-nums", over ? "text-destructive" : "text-muted-foreground")}>{value.length}/{max}</span></span>
      {area
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={4} placeholder={placeholder} className={cn(fieldClass, "mt-1.5 h-auto py-2 leading-relaxed")} />
        : <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn(fieldClass, "mt-1.5")} />}
      {hint && <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function SiteManager({ initialTab, settings, content, messages, announcements, changes, media, photos, courses }: {
  initialTab?: string; settings: SiteSettings; content: SiteContent; messages: ContactMessage[]; announcements: number; changes: SiteChange[]; media: MediaFile[];
  photos: AdminSitePhoto[]; courses: AdminOnlineCourse[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initialTab) ? (initialTab as Tab) : "apercu");
  const [values, setValues] = useState<SiteContent>(content);
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [mediaQuery, setMediaQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(values) !== JSON.stringify(content);
  const set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => setValues((v) => ({ ...v, [key]: value }));
  const unread = messages.filter((m) => !m.handled).length;
  const storage = media.reduce((sum, f) => sum + f.size, 0);

  const go = (t: Tab) => { setTab(t); const url = new URL(window.location.href); url.searchParams.set("onglet", t); window.history.replaceState(null, "", url); };
  const publish = () => start(async () => {
    const res = await saveSiteContent(values);
    if (res.ok) { toast.success(res.message); router.refresh(); } else toast.error(res.message);
  });
  const toggleRegistrations = () => start(async () => {
    const res = await setRegistrations(!settings.registrations_open);
    if (res.ok) { toast.success(res.message); router.refresh(); } else toast.error(res.message);
  });
  const handle = (m: ContactMessage) => start(async () => {
    const res = await markContactHandled(m.id, !m.handled);
    if (res.ok) { toast.success(res.message); router.refresh(); } else toast.error(res.message);
  });

  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    const types: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
    setUploading(true);
    let ok = 0;
    for (const file of Array.from(list)) {
      if (!types[file.type]) { toast.error(`${file.name} : formats acceptés PNG, JPG ou WebP.`); continue; }
      if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} dépasse 5 Mo.`); continue; }
      const base = file.name.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "image";
      const path = `site/${base}-${Date.now().toString(36)}.${types[file.type]}`;
      const { error } = await createClient().storage.from("site-branding").upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (error) toast.error(`${file.name} : dépôt refusé.`); else ok++;
    }
    setUploading(false);
    if (input.current) input.current.value = "";
    if (ok) { toast.success(`${ok} image${ok > 1 ? "s" : ""} ajoutée${ok > 1 ? "s" : ""}.`); router.refresh(); }
  };
  const remove = (name: string) => start(async () => {
    if (`site/${name}` === settings.logo_path) { toast.error("Cette image est le logo actuel : remplacez d’abord le logo dans Identité."); return; }
    const { error } = await createClient().storage.from("site-branding").remove([`site/${name}`]);
    if (error) toast.error("Suppression refusée."); else { toast.success("Image supprimée."); router.refresh(); }
  });

  const shownMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => (!onlyOpen || !m.handled) && (!q || `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase().includes(q)));
  }, [messages, query, onlyOpen]);
  const shownMedia = media.filter((f) => f.name.toLowerCase().includes(mediaQuery.trim().toLowerCase()));

  const publishBar = (
    <div className={cn("sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 px-4 py-3 shadow-lift backdrop-blur md:bottom-4", !dirty && "opacity-80")}>
      <p className="text-sm text-muted-foreground">{dirty ? "Modifications non publiées." : "Tout est publié."} Un champ vide garde le texte d’origine.</p>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" disabled={!dirty || pending} onClick={() => setValues(content)}><RotateCcw className="h-4 w-4" /> Annuler</Button>
        <Button size="sm" disabled={!dirty || pending} onClick={publish}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Publier</Button>
      </div>
    </div>
  );

  return (
    <div>
      <div role="tablist" aria-label="Sections du site" className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => go(t.id)}
            className={cn("shrink-0 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors", tab === t.id ? "border-primary/40 bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:text-foreground")}>
            {t.label}{t.id === "messages" && unread > 0 && <span className="ml-1.5 rounded-full bg-destructive px-1.5 text-[10px] font-bold text-destructive-foreground">{unread}</span>}
          </button>
        ))}
      </div>

      {tab === "apercu" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Messages à traiter", value: unread, icon: Inbox, to: "messages" as Tab, tone: unread ? "text-destructive" : "" },
              { label: "Images en ligne", value: media.length, icon: ImageIcon, to: "medias" as Tab, tone: "" },
              { label: "Stockage utilisé", value: bytes(storage), icon: FileImage, to: "medias" as Tab, tone: "" },
              { label: "Photos de l’Institut", value: photos.filter((p) => p.active).length, icon: ImageIcon, to: "photos" as Tab, tone: "" },
              { label: "Cours en ligne publiés", value: courses.filter((c) => c.published).length, icon: Globe, to: "cours" as Tab, tone: "" },
              { label: "Annonces actives", value: announcements, icon: Megaphone, to: null, tone: "" },
            ].map(({ label, value, icon: Icon, to, tone }) => (
              <button key={label} type="button" disabled={!to} onClick={() => to && go(to)} className="group rounded-xl border bg-card p-4 text-left shadow-soft transition-all enabled:hover:-translate-y-0.5 enabled:hover:border-primary/40">
                <Icon aria-hidden className="h-5 w-5 text-primary" />
                <p className={cn("mt-3 font-display text-2xl font-extrabold tabular-nums", tone)}>{value}</p>
                <p className="text-xs font-semibold text-muted-foreground">{label}</p>
              </button>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-xl border bg-card p-5 shadow-soft">
              <h2 className="font-bold">État du site</h2>
              <ul className="mt-3 divide-y text-sm">
                <li className="flex items-center justify-between gap-3 py-2.5">
                  <span>Inscriptions publiques</span>
                  <span className="flex items-center gap-2">
                    <Status value={settings.registrations_open ? "open" : "closed"} label={settings.registrations_open ? "Ouvertes" : "Fermées"} tone={settings.registrations_open ? "good" : "warn"} />
                    <Button size="sm" variant="outline" disabled={pending} onClick={toggleRegistrations}>{settings.registrations_open ? <><Lock className="h-4 w-4" /> Fermer</> : <><LockOpen className="h-4 w-4" /> Ouvrir</>}</Button>
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 py-2.5"><span>Bandeau d’information</span><Status value="b" label={content.banner_active ? "Affiché" : "Masqué"} tone={content.banner_active ? "info" : "muted"} /></li>
                <li className="flex items-center justify-between gap-3 py-2.5"><span>Page d’accueil</span><Status value="h" label={content.hero_title ? "Personnalisée" : "Texte d’origine"} tone={content.hero_title ? "info" : "muted"} /></li>
                <li className="flex items-center justify-between gap-3 py-2.5"><span>Logo</span><Status value="l" label={settings.logo_path ? "Personnalisé" : "Logo IPJ"} tone={settings.logo_path ? "info" : "muted"} /></li>
                <li className="flex items-center justify-between gap-3 py-2.5"><span>Dernière publication</span><span className="tabular-nums text-muted-foreground">{settings.updated_at ? dayTime(settings.updated_at) : "—"}</span></li>
              </ul>
            </section>
            <section className="rounded-xl border bg-card p-5 shadow-soft">
              <h2 className="font-bold">Dernières modifications</h2>
              {changes.length === 0 ? <p className="mt-6 text-center text-sm text-muted-foreground">Aucune modification enregistrée.</p> : (
                <ol className="mt-3 space-y-3 border-l-2 border-primary/20 pl-4 text-sm">
                  {changes.map((c) => (
                    <li key={c.id} className="relative"><span aria-hidden className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-card" />
                      <span className="font-semibold">{c.title}</span><span className="block text-xs text-muted-foreground">{c.by} · {dayTime(c.at)}</span></li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === "identite" && <div className="max-w-3xl"><SettingsForm settings={settings} /></div>}

      {tab === "photos" && <SitePhotosManager photos={photos} media={media.map((f) => f.name)} />}

      {tab === "cours" && <OnlineCoursesManager courses={courses} />}

      {tab === "accueil" && (
        <>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <section className="space-y-4 rounded-xl border bg-card p-5 shadow-soft">
              <Field label="Surtitre" value={values.hero_eyebrow} max={80} onChange={(v) => set("hero_eyebrow", v)} placeholder={DEFAULTS.eyebrow} />
              <Field label="Titre principal" value={values.hero_title} max={140} onChange={(v) => set("hero_title", v)} placeholder={DEFAULTS.title} hint="Le dernier mot est mis en valeur en doré." />
              <Field label="Texte d’accroche" value={values.hero_text} max={400} area onChange={(v) => set("hero_text", v)} placeholder={DEFAULTS.text} />
              <Field label="Bouton principal" value={values.hero_cta} max={40} onChange={(v) => set("hero_cta", v)} placeholder={DEFAULTS.cta} />
            </section>
            <section aria-label="Aperçu" className="overflow-hidden rounded-xl border shadow-soft">
              <p className="border-b bg-muted/50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Aperçu en direct</p>
              <div className="ink-texture bg-ink p-6 text-ink-foreground sm:p-8">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-highlight">{values.hero_eyebrow || DEFAULTS.eyebrow}</p>
                {(() => {
                  const words = (values.hero_title || DEFAULTS.title).trim().split(/\s+/);
                  return <p className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{words.slice(0, -1).join(" ")} <span className="text-highlight">{words.at(-1)}</span></p>;
                })()}
                <p className="mt-4 text-sm leading-relaxed text-ink-foreground/80">{values.hero_text || DEFAULTS.text}</p>
                <span className="mt-5 inline-flex rounded-md bg-highlight px-4 py-2 text-sm font-bold text-highlight-foreground">{values.hero_cta || DEFAULTS.cta} →</span>
              </div>
            </section>
          </div>
          {publishBar}
        </>
      )}

      {tab === "bandeau" && (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="space-y-4 rounded-xl border bg-card p-5 shadow-soft">
              <h2 className="font-bold">Bandeau en haut du site</h2>
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="checkbox" checked={values.banner_active} onChange={(e) => set("banner_active", e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" /> Afficher le bandeau
              </label>
              <Field label="Message" value={values.banner_text} max={200} onChange={(v) => set("banner_text", v)} placeholder="Préinscriptions 2027-2028 ouvertes : déposez votre dossier dès maintenant." />
              <Field label="Lien (facultatif)" value={values.banner_link} max={300} onChange={(v) => set("banner_link", v)} placeholder="/contact ou https://…" />
              <fieldset>
                <legend className="text-sm font-semibold">Couleur</legend>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {(Object.keys(TONES) as SiteContent["banner_tone"][]).map((t) => (
                    <button key={t} type="button" aria-pressed={values.banner_tone === t} onClick={() => set("banner_tone", t)}
                      className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-offset-2 ring-offset-background", TONES[t].cls, values.banner_tone === t && "ring-2 ring-ring")}>
                      {values.banner_tone === t && <Check className="h-3.5 w-3.5" />}{TONES[t].label}
                    </button>
                  ))}
                </div>
              </fieldset>
              {values.banner_text && <div className={cn("rounded-md px-4 py-2 text-center text-sm font-semibold", TONES[values.banner_tone].cls)}>{values.banner_text}{values.banner_link && " →"}</div>}
            </section>
            <section className="space-y-4 rounded-xl border bg-card p-5 shadow-soft">
              <h2 className="font-bold">Référencement et réseaux</h2>
              <Field label="Description pour Google" value={values.seo_description} max={200} area onChange={(v) => set("seo_description", v)} hint="Affichée sous le titre dans les résultats de recherche et les aperçus de liens." />
              {values.seo_description && (
                <div className="rounded-md border bg-background p-3 text-sm">
                  <p className="truncate text-xs text-success">{typeof window !== "undefined" ? window.location.host : "ipj"}</p>
                  <p className="font-semibold text-primary">{SITE.name} · {SITE.organization}</p>
                  <p className="line-clamp-2 text-muted-foreground">{values.seo_description}</p>
                </div>
              )}
              <Field label="Page Facebook" value={values.social_facebook} max={300} onChange={(v) => set("social_facebook", v)} placeholder="https://facebook.com/…" />
              <Field label="Page LinkedIn" value={values.social_linkedin} max={300} onChange={(v) => set("social_linkedin", v)} placeholder="https://linkedin.com/company/…" />
              <Field label="Numéro WhatsApp" value={values.social_whatsapp} max={20} onChange={(v) => set("social_whatsapp", v)} placeholder="+228 90 00 00 00" />
            </section>
          </div>
          {publishBar}
        </>
      )}

      {tab === "medias" && (
        <section className="rounded-xl border bg-card shadow-soft">
          <div className="flex flex-wrap items-center gap-2 border-b p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={mediaQuery} onChange={(e) => setMediaQuery(e.target.value)} placeholder="Chercher une image…" aria-label="Chercher une image" className={cn(fieldClass, "pl-9")} />
            </div>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
            <Button size="sm" disabled={uploading} onClick={() => input.current?.click()}>{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Ajouter des images</Button>
          </div>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
            className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shownMedia.map((f) => {
              const url = publicUrl(f.name);
              return (
                <figure key={f.name} className="group overflow-hidden rounded-lg border bg-background">
                  <div className="relative aspect-video bg-[repeating-conic-gradient(hsl(var(--muted))_0_25%,transparent_0_50%)] bg-[length:16px_16px]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- images du stockage public, tailles inconnues */}
                    <img src={url} alt={f.name} loading="lazy" className="absolute inset-0 h-full w-full object-contain p-2" />
                    {`site/${f.name}` === settings.logo_path && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">Logo actuel</span>}
                  </div>
                  <figcaption className="border-t p-2.5">
                    <p className="truncate text-xs font-semibold" title={f.name}>{f.name}</p>
                    <p className="text-[11px] text-muted-foreground">{bytes(f.size)}{f.at ? ` · ${dayTime(f.at)}` : ""}</p>
                    <div className="mt-2 flex gap-1">
                      <Button size="sm" variant="outline" className="h-7 flex-1 px-2 text-xs" onClick={() => { navigator.clipboard.writeText(url); toast.success("Lien copié."); }}><Copy className="h-3.5 w-3.5" /> Lien</Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2" asChild><a href={url} target="_blank" rel="noreferrer" aria-label={`Ouvrir ${f.name}`}><ExternalLink className="h-3.5 w-3.5" /></a></Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:text-destructive" disabled={pending} onClick={() => remove(f.name)} aria-label={`Supprimer ${f.name}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </figcaption>
                </figure>
              );
            })}
            {shownMedia.length === 0 && (
              <button type="button" onClick={() => input.current?.click()} className="col-span-full rounded-lg border-2 border-dashed py-14 text-center text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
                <ImageIcon className="mx-auto mb-2 h-8 w-8 text-primary/60" />{media.length ? "Aucune image ne correspond." : "Déposez vos images ici (PNG, JPG, WebP, 5 Mo maximum)."}
              </button>
            )}
          </div>
        </section>
      )}

      {tab === "messages" && (
        <section className="rounded-xl border bg-card shadow-soft">
          <div className="flex flex-wrap items-center gap-2 border-b p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom, adresse, sujet…" aria-label="Chercher un message" className={cn(fieldClass, "pl-9")} />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} className="h-4 w-4" /> À traiter seulement</label>
          </div>
          <ul className="divide-y">
            {shownMessages.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setOpen(open === m.id ? null : m.id)} aria-expanded={open === m.id} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50">
                  <Mail aria-hidden className={cn("mt-0.5 h-4 w-4 shrink-0", m.handled ? "text-muted-foreground" : "text-primary")} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm", !m.handled && "font-bold")}>{m.subject}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.name} · {m.email}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{dayTime(m.created_at)}</span>
                </button>
                {open === m.id && (
                  <div className="border-t bg-muted/30 px-4 py-3 pl-11">
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.message}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" asChild><a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re : ${m.subject}`)}`}><Send className="h-4 w-4" /> Répondre</a></Button>
                      <Button size="sm" variant="outline" disabled={pending} onClick={() => handle(m)}>{m.handled ? <><RotateCcw className="h-4 w-4" /> Rouvrir</> : <><Check className="h-4 w-4" /> Marquer traité</>}</Button>
                      <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(m.email); toast.success("Adresse copiée."); }}><Copy className="h-4 w-4" /> Copier l’adresse</Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
            {shownMessages.length === 0 && <li className="px-4 py-12 text-center text-sm text-muted-foreground"><Globe className="mx-auto mb-2 h-8 w-8 text-primary/50" />{onlyOpen ? "Aucun message en attente." : "Aucun message."}</li>}
          </ul>
        </section>
      )}
    </div>
  );
}
