"use client";

import { Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { fieldClass } from "@/components/erp/record-form";
import { Panel } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { saveEstablishment } from "@/lib/actions/erp";

const FIELDS: { name: string; label: string; type?: string; wide?: boolean; required?: boolean }[] = [
  { name: "name", label: "Nom officiel", required: true, wide: true }, { name: "motto", label: "Devise", wide: true },
  { name: "address", label: "Adresse" }, { name: "city", label: "Ville" }, { name: "phone", label: "Téléphone", type: "tel" }, { name: "email", label: "E-mail", type: "email" },
  { name: "head_name", label: "Chef d'établissement" }, { name: "head_title", label: "Titre (signature)" },
];
const RULES = [
  { name: "absence_threshold", label: "Seuil d'alerte d'absences", hint: "absences non justifiées avant alerte" },
  { name: "library_penalty_per_day", label: "Pénalité de retard (bibliothèque)", hint: "FCFA par jour" },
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
                <input name={f.name} type={f.type ?? "text"} defaultValue={values[f.name] ?? ""} required={f.required} className={`${fieldClass} mt-1.5`} />
              </label>
            ))}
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
