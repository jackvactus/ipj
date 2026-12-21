"use client";

import { AlertCircle, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/lib/erp/styles";
import { cn } from "@/lib/utils";

/**
 * Briques des formulaires GNOSIS : sections à deux colonnes (intitulé à gauche,
 * champs alignés sur une grille de 12 à droite), libellés et aides homogènes,
 * unités dans les champs, barre d'enregistrement toujours visible.
 */

export const SPAN = { 3: "sm:col-span-3", 4: "sm:col-span-4", 6: "sm:col-span-6", 8: "sm:col-span-8", 12: "sm:col-span-12" } as const;
export type Span = keyof typeof SPAN;

export function FormSection({ title, description, icon, children, className, wide }: {
  title: string; description?: React.ReactNode; icon?: React.ReactNode; children: React.ReactNode; className?: string;
  /** Titre au-dessus et contenu sur toute la largeur (tableaux de lignes). */
  wide?: boolean;
}) {
  return (
    <section className={cn("grid gap-x-8 gap-y-4 border-b py-6 first:pt-0 last:border-b-0 last:pb-0", !wide && "lg:grid-cols-[15rem_minmax(0,1fr)]", className)}>
      <header className={cn("lg:pt-1", wide && "flex flex-wrap items-baseline gap-x-3 [&>p]:mt-0")}>
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          {icon && <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10 text-primary [&_svg]:h-4 [&_svg]:w-4">{icon}</span>}
          {title}
        </h3>
        {description && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{description}</p>}
      </header>
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-12">{children}</div>
    </section>
  );
}

export function FormField({ label, htmlFor, required, hint, error, span = 6, children, className }: {
  label: React.ReactNode; htmlFor?: string; required?: boolean; hint?: React.ReactNode; error?: string | null; span?: Span; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn("min-w-0", SPAN[span], className)}>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline gap-1 text-[13px] font-semibold leading-none text-foreground">
        {label}
        {required ? <span className="text-destructive" aria-hidden>*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-destructive"><AlertCircle className="h-3.5 w-3.5" aria-hidden />{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-snug text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Champ avec unité (F CFA, %, jours…) alignée à droite, chiffres tabulaires. */
export function AffixInput({ suffix, prefix, className, align = "right", ...props }: React.InputHTMLAttributes<HTMLInputElement> & { suffix?: string; prefix?: string; align?: "left" | "right" }) {
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-muted-foreground">{prefix}</span>}
      <input {...props} className={cn(fieldClass, "tabular-nums", align === "right" && "text-right", prefix && "pl-10", suffix && (suffix.length > 2 ? "pr-14" : "pr-9"), className)} />
      {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-muted-foreground">{suffix}</span>}
    </div>
  );
}

/** Case à cocher présentée en carte : intitulé, aide, zone cliquable entière. */
export function CheckCard({ id, name, label, hint, defaultChecked, checked, onChange, span = 6 }: {
  id: string; name?: string; label: string; hint?: string; defaultChecked?: boolean; checked?: boolean; onChange?: (v: boolean) => void; span?: Span;
}) {
  return (
    <label htmlFor={id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border bg-background px-3.5 py-3 transition-colors hover:border-primary/40 has-[:checked]:border-primary/50 has-[:checked]:bg-primary/[0.04]", SPAN[span])}>
      <input id={id} name={name} type="checkbox" defaultChecked={defaultChecked} checked={checked} onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]" />
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-tight">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

/** Barre d'enregistrement collée en bas de l'écran pendant la saisie. */
export function FormActions({ pending, dirty, submitLabel = "Enregistrer", onCancel, cancelLabel = "Annuler", extra, disabled, icon }: {
  pending?: boolean; dirty?: boolean; submitLabel?: string; onCancel?: () => void; cancelLabel?: string; extra?: React.ReactNode; disabled?: boolean; icon?: React.ReactNode;
}) {
  return (
    <div className="no-print sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-1 mt-6 flex flex-wrap items-center gap-3 rounded-xl border bg-background/95 px-4 py-3 shadow-[0_-8px_30px_-12px_hsl(var(--foreground)/0.25)] backdrop-blur lg:bottom-4">
      <p className="mr-auto flex items-center gap-2 text-xs text-muted-foreground">
        {dirty ? <><span className="h-2 w-2 rounded-full bg-warning" aria-hidden />Modifications non enregistrées</> : <><span className="text-destructive">*</span> Champ obligatoire</>}
      </p>
      {extra}
      {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>{cancelLabel}</Button>}
      <Button type="submit" disabled={pending || disabled} className="min-w-[9rem]">
        {pending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : icon ?? <Save className="mr-1.5 h-4 w-4" />}{submitLabel}
      </Button>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{message}
    </p>
  );
}

const MONEY = /^(amount|total|paid|planned|cost|fee|unit_cost|base_salary|hourly_rate|monthly_fee|cost_per_meal|application_fee|estimated_amount|penalty|unit_amount|opening_amount|counted_amount|expected_amount|budget|ceiling|net_amount|discount_amount|exemption_amount|scholarship_amount|library_penalty_per_day|gross|net|deductions|employer_charges|price|deposit)$/;
const PERCENT = /^(rate|tax_rate|discount_limit_percent|percent|.*_percent)$/;

/** Unité affichée dans un champ numérique, d'après le nom de la colonne. */
export function unitOf(name: string, currency = "F CFA") {
  if (MONEY.test(name)) return currency;
  if (PERCENT.test(name)) return "%";
  if (/_days$|^days$|lifetime_years/.test(name)) return name.includes("years") ? "ans" : "jours";
  if (/hours/.test(name)) return "h";
  if (/minutes/.test(name)) return "min";
  return undefined;
}
