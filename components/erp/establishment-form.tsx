"use client";

import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { fieldClass } from "@/lib/erp/styles";
import { Panel } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { saveEstablishment } from "@/lib/actions/erp";

const FIELDS: { name: string; label: string; type?: string; wide?: boolean; required?: boolean; options?: { value: string; label: string }[] }[] = [
  { name: "name", label: "Nom officiel", required: true, wide: true }, { name: "motto", label: "Devise", wide: true },
  { name: "address", label: "Adresse" }, { name: "city", label: "Ville" }, { name: "country", label: "Pays", required: true }, { name: "phone", label: "Téléphone", type: "tel" }, { name: "email", label: "E-mail", type: "email" },
  { name: "website", label: "Site internet", type: "url", wide: true },
  { name: "head_name", label: "Chef d'établissement" }, { name: "head_title", label: "Titre (signature)", required: true },
  { name: "kind", label: "Type d’établissement", options: [
    { value: "maternelle", label: "Maternelle" }, { value: "primaire", label: "Primaire" }, { value: "secondaire", label: "Secondaire" },
    { value: "superieur", label: "Supérieur" }, { value: "professionnel", label: "Formation professionnelle" }, { value: "groupe", label: "Groupe scolaire" },
  ] },
  { name: "brand_color", label: "Couleur de l’établissement", type: "color" },
];
const REGIONAL_FIELDS = [
  { name: "currency", label: "Devise d’affichage", options: [{ value: "XOF", label: "XOF — Franc CFA (BCEAO)" }, { value: "XAF", label: "XAF — Franc CFA (BEAC)" }, { value: "GHS", label: "GHS — Cedi ghanéen" }, { value: "NGN", label: "NGN — Naira nigérian" }, { value: "USD", label: "USD — Dollar américain" }, { value: "EUR", label: "EUR — Euro" }] },
  { name: "locale", label: "Langue et région", options: [{ value: "fr-TG", label: "Français — Togo" }, { value: "fr-FR", label: "Français — France" }, { value: "en-GH", label: "English — Ghana" }, { value: "en-NG", label: "English — Nigeria" }] },
  { name: "timezone", label: "Fuseau horaire", options: [{ value: "Africa/Lome", label: "Lomé (UTC+00:00)" }, { value: "Africa/Abidjan", label: "Abidjan (UTC+00:00)" }, { value: "Africa/Dakar", label: "Dakar (UTC+00:00)" }, { value: "Africa/Accra", label: "Accra (UTC+00:00)" }, { value: "Africa/Lagos", label: "Lagos (UTC+01:00)" }, { value: "Africa/Douala", label: "Douala (UTC+01:00)" }, { value: "Europe/Paris", label: "Paris" }, { value: "UTC", label: "UTC" }] },
];
const RULES = [
  { name: "absence_threshold", label: "Seuil d'alerte d'absences", hint: "absences non justifiées avant alerte" },
  { name: "absence_window_days", label: "Fenêtre de calcul des absences", hint: "nombre de jours observés" },
  { name: "library_penalty_per_day", label: "Pénalité de retard (bibliothèque)", hint: "FCFA par jour" },
  { name: "library_max_loans", label: "Prêts maximum par étudiant", hint: "exemplaires empruntés en même temps" },
  { name: "discount_limit_percent", label: "Remise maximale sans validation", hint: "en %" },
];

export function EstablishmentForm({ values, modules }: { values: Record<string, string | number | null>; modules: { code: string; label: string; enabled: boolean }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form action={(form) => start(async () => {
      const res = await saveEstablishment(form);
      if (!res.ok) { toast.error(res.message); return; }
      toast.success(res.message);
      router.refresh();
    })} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <Panel title="Fiche de l'établissement" description={`Code ${values.code ?? ""} · le code ne change pas : il figure sur les matricules et les reçus.`}>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <label key={f.name} className={f.wide ? "text-sm font-semibold sm:col-span-2" : "text-sm font-semibold"}>{f.label}
                {f.options ? <select name={f.name} defaultValue={String(values[f.name] ?? f.options[0].value)} className={`${fieldClass} mt-1.5`}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                  : <input name={f.name} type={f.type ?? "text"} defaultValue={values[f.name] ?? ""} required={f.required} className={`${fieldClass} mt-1.5 ${f.type === "color" ? "h-11 cursor-pointer p-1.5" : ""}`} />}
              </label>
            ))}
          </div>
        </Panel>
        <Panel title="Paramètres régionaux" description="Ces choix alimentent les dates, les reçus et les montants affichés dans l’établissement.">
          <div className="grid gap-4 sm:grid-cols-2">
            {REGIONAL_FIELDS.map((f) => (
              <label key={f.name} className="text-sm font-semibold">{f.label}
                <select name={f.name} defaultValue={String(values[f.name] ?? f.options[0].value)} className={`${fieldClass} mt-1.5`}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              </label>
            ))}
            <label className="text-sm font-semibold sm:col-span-2">Jours de relance des factures
              <input name="reminder_steps" defaultValue={Array.isArray(values.reminder_steps) ? values.reminder_steps.join(", ") : values.reminder_steps ?? "3, 15, 30"} className={`${fieldClass} mt-1.5`} />
              <span className="mt-1 block text-xs font-normal text-muted-foreground">Jours après l’échéance, séparés par des virgules (ex. 3, 15, 30).</span>
            </label>
          </div>
        </Panel>
        <Panel title="Règles de l'établissement">
          <div className="grid gap-4 sm:grid-cols-3">
            {RULES.map((f) => (
              <label key={f.name} className="text-sm font-semibold">{f.label}
                <input name={f.name} inputMode="numeric" defaultValue={values[f.name] ?? ""} className={`${fieldClass} mt-1.5 tabular-nums`} />
                <span className="mt-1 block text-xs font-normal text-muted-foreground">{f.hint}</span>
              </label>
            ))}
          </div>
        </Panel>
      </div>
      <Panel title="Modules activés" description="Décochez ce que l'école n'utilise pas.">
        <ul className="grid gap-1.5">
          {modules.map((m) => (
            <li key={m.code}>
              <label className="flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:border-primary/40 has-[:checked]:border-primary/40 has-[:checked]:bg-primary/5">
                <input type="checkbox" name="modules" value={m.code} defaultChecked={m.enabled} className="h-4 w-4 accent-[hsl(var(--primary))]" />{m.label}
              </label>
            </li>
          ))}
        </ul>
        <Button type="submit" className="mt-5 w-full" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer</Button>
      </Panel>
    </form>
  );
}
