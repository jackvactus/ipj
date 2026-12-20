"use client";

import Image from "next/image";
import { ImagePlus, Loader2, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useAction } from "@/components/admin/use-action";
import { Section } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { saveSettings } from "@/lib/actions/administration";
import type { SiteSettings } from "@/lib/settings";
import { SITE, siteLogoUrl } from "@/lib/site";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [values, setValues] = useState({ ...settings, phone: settings.phone ?? "" });
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const savedLogo = useRef(settings.logo_path);
  const { pending, run } = useAction();
  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => setValues({ ...values, [key]: value });
  const logo = preview ?? siteLogoUrl(values.logo_path);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const uploadLogo = async (file?: File) => {
    if (!file) return;
    const extensions: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
    if (!extensions[file.type]) { toast.error("Choisissez un logo PNG, JPG ou WebP."); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Le logo ne doit pas dépasser 5 Mo."); return; }
    setUploading(true);
    try {
      const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const path = `site/${id}.${extensions[file.type]}`;
      const { data, error } = await createClient().storage.from("site-branding").upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (error) { toast.error("Le dépôt du logo a échoué. Vérifiez votre connexion et vos droits."); return; }
      set("logo_path", data.path);
      setPreview(URL.createObjectURL(file));
      toast.success("Logo chargé. Enregistrez les paramètres pour le publier.");
    } catch {
      toast.error("Impossible de déposer le logo depuis ce navigateur.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveSettings(values), () => {
          const previous = savedLogo.current;
          if (previous && previous !== values.logo_path) void createClient().storage.from("site-branding").remove([previous]);
          savedLogo.current = values.logo_path;
          setPreview(null);
        });
      }}
    >
      <Section title="Organisme" description="Un champ vide reprend les informations publiques de l'Institut, affichées en gris.">
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="s-org">Nom de l&apos;organisme</Label><Input id="s-org" value={values.organization} onChange={(e) => set("organization", e.target.value)} required maxLength={160} /></div>
          <div className="space-y-1.5"><Label htmlFor="s-address">Adresse</Label><Input id="s-address" value={values.address} onChange={(e) => set("address", e.target.value)} maxLength={300} placeholder={SITE.publisher.address} /></div>
          <div className="space-y-1.5"><Label htmlFor="s-phone">Téléphone</Label><Input id="s-phone" value={values.phone} onChange={(e) => set("phone", e.target.value)} maxLength={120} placeholder={SITE.publisher.phone} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="s-email">Email de contact</Label><Input id="s-email" type="email" value={values.contact_email} onChange={(e) => set("contact_email", e.target.value)} maxLength={200} placeholder={SITE.publisher.email} /></div>
            <div className="space-y-1.5"><Label htmlFor="s-director">Directeur ou directrice de la publication</Label><Input id="s-director" value={values.director} onChange={(e) => set("director", e.target.value)} maxLength={160} placeholder={SITE.publisher.director} /></div>
          </div>
        </div>
      </Section>

      <Section title="Logo du site" description="Le logo apparaît dans l’en-tête et le pied de page du site public. PNG, JPG ou WebP — 5 Mo maximum.">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid min-h-28 w-full max-w-[19rem] place-items-center rounded-xl border bg-white p-4">
            {logo ? <Image src={logo} alt="Aperçu du logo du site" width={320} height={96} unoptimized className="max-h-20 w-auto max-w-full object-contain" /> : <div className="flex items-center gap-2 text-sm text-muted-foreground"><ImagePlus aria-hidden className="h-5 w-5" /> Logo GNOSIS par défaut</div>}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-input bg-card px-4 text-sm font-bold transition-colors hover:border-primary/40 hover:bg-accent">
              {uploading ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Upload aria-hidden className="mr-2 h-4 w-4" />}
              {uploading ? "Dépôt…" : "Choisir un logo"}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploading || pending} onChange={(event) => { void uploadLogo(event.target.files?.[0]); event.currentTarget.value = ""; }} />
            </label>
            {values.logo_path && <Button type="button" variant="outline" disabled={uploading || pending} onClick={() => { set("logo_path", null); setPreview(null); }}><Trash2 aria-hidden className="mr-2 h-4 w-4" /> Retirer le logo</Button>}
          </div>
        </div>
      </Section>

      <Section title="Inscriptions" description="Fermées, seul un administrateur peut créer des comptes. La règle est appliquée par la base de données.">
        <label className="flex items-center gap-3 font-bold">
          <Switch checked={values.registrations_open} onCheckedChange={(value) => set("registrations_open", value)} />
          {values.registrations_open ? "Les inscriptions sont ouvertes" : "Les inscriptions sont fermées"}
        </label>
      </Section>

      <Section title="Bandeau d'information" description="Affiché à toutes les personnes connectées, par exemple pour prévenir d'une maintenance. Laissez vide pour le retirer.">
        <Textarea value={values.notice} onChange={(e) => set("notice", e.target.value)} rows={2} maxLength={300} aria-label="Bandeau d'information" />
      </Section>

      <Button type="submit" size="lg" disabled={pending || uploading}>{pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Save aria-hidden className="mr-2 h-4 w-4" />} Enregistrer les paramètres</Button>
    </form>
  );
}
