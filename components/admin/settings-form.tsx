"use client";

import { Save } from "lucide-react";
import { useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { Section } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { saveSettings } from "@/lib/actions/administration";
import type { SiteSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [values, setValues] = useState({ ...settings, phone: settings.phone ?? "" });
  const { pending, run } = useAction();
  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => setValues({ ...values, [key]: value });

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveSettings(values));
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

      <Section title="Inscriptions" description="Fermées, seul un administrateur peut créer des comptes. La règle est appliquée par la base de données.">
        <label className="flex items-center gap-3 font-bold">
          <Switch checked={values.registrations_open} onCheckedChange={(value) => set("registrations_open", value)} />
          {values.registrations_open ? "Les inscriptions sont ouvertes" : "Les inscriptions sont fermées"}
        </label>
      </Section>

      <Section title="Bandeau d'information" description="Affiché à toutes les personnes connectées, par exemple pour prévenir d'une maintenance. Laissez vide pour le retirer.">
        <Textarea value={values.notice} onChange={(e) => set("notice", e.target.value)} rows={2} maxLength={300} aria-label="Bandeau d'information" />
      </Section>

      <Button type="submit" size="lg" disabled={pending}><Save aria-hidden className="mr-2 h-4 w-4" /> Enregistrer</Button>
    </form>
  );
}
