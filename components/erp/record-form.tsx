"use client";

import { Archive, ArchiveRestore, Loader2, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { archiveRecord, saveRecord } from "@/lib/actions/erp";
import { columnLabel, valueLabel, WEEKDAYS } from "@/lib/erp/labels";
import type { Column } from "@/lib/erp/resources";
import { cn } from "@/lib/utils";

export type RefOptions = Record<string, { id: string; label: string }[]>;

export const fieldClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60";
const LONG = /(description|notes?|content|body|comment|reason|motive|remark|address|summary|objectives|treatment|symptoms|allergies|instructions|purpose|details|message|text|observations|conditions)$/;

function inputValue(c: Column, v: unknown) {
  if (v == null) return "";
  if (c.type === "timestamptz") return String(v).slice(0, 16);
  if (c.type === "time") return String(v).slice(0, 5);
  if (c.type === "text[]") return (v as string[]).join(", ");
  return String(v);
}

/** Un champ du formulaire, choisi d'après le type de la colonne. */
function Field({ c, value, refs }: { c: Column; value: unknown; refs: RefOptions }) {
  const id = `f-${c.name}`;
  const label = (
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
      {columnLabel(c.name)}{c.required && <span className="ml-0.5 text-destructive" aria-hidden>*</span>}
    </label>
  );
  if (c.type === "boolean") {
    return (
      <label htmlFor={id} className="flex h-full items-center gap-3 rounded-md border bg-background px-3 py-2.5 text-sm font-semibold sm:col-span-1">
        <input id={id} type="checkbox" name={c.name} defaultChecked={Boolean(value)} className="h-4 w-4 accent-[hsl(var(--primary))]" />
        {columnLabel(c.name)}
      </label>
    );
  }
  let control: React.ReactNode;
  if (c.ref) {
    control = (
      <select id={id} name={c.name} defaultValue={value == null ? "" : String(value)} required={c.required} className={fieldClass}>
        <option value="">{c.required ? "Choisir…" : "Aucun"}</option>
        {(refs[c.name] ?? []).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    );
  } else if (c.options?.length) {
    control = (
      <select id={id} name={c.name} defaultValue={value == null ? (c.required ? c.options[0] : "") : String(value)} required={c.required} className={fieldClass}>
        {!c.required && <option value="">—</option>}
        {c.options.map((o) => <option key={o} value={o}>{valueLabel(o)}</option>)}
      </select>
    );
  } else if (c.name === "weekday") {
    control = (
      <select id={id} name={c.name} defaultValue={value == null ? "1" : String(value)} className={fieldClass}>
        {WEEKDAYS.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
      </select>
    );
  } else if (c.type === "text" && (LONG.test(c.name) || (c.max ?? 0) > 300)) {
    return (
      <div className="sm:col-span-2">
        {label}
        <textarea id={id} name={c.name} defaultValue={inputValue(c, value)} required={c.required} maxLength={c.max} rows={3} className={cn(fieldClass, "h-auto min-h-[84px] py-2")} />
      </div>
    );
  } else {
    const type = c.type === "date" ? "date" : c.type === "timestamptz" ? "datetime-local" : c.type === "time" ? "time" : ["integer", "bigint", "smallint", "numeric"].includes(c.type) ? "text" : c.name.includes("email") ? "email" : c.name.includes("phone") ? "tel" : "text";
    const numeric = ["integer", "bigint", "smallint", "numeric"].includes(c.type);
    control = (
      <input id={id} name={c.name} type={type} inputMode={numeric ? "decimal" : undefined} defaultValue={inputValue(c, value)} required={c.required} maxLength={c.max}
        placeholder={c.type === "text[]" ? "Séparer par des virgules" : undefined} className={cn(fieldClass, numeric && "tabular-nums")} />
    );
  }
  return <div>{label}{control}</div>;
}

/** Formulaire générique de création ou de modification. */
export function RecordForm({ module, slug, id, columns, values, refs, after }: {
  module: string; slug: string; id: string | null; columns: Column[]; values?: Record<string, unknown>; refs: RefOptions; after: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      action={(form) => start(async () => {
        setError(null);
        const res = await saveRecord(module, slug, id, form);
        if (!res.ok) { setError(res.message ?? "Échec."); toast.error(res.message); return; }
        toast.success(res.message);
        router.push(after.replace(":id", res.id ?? ""));
        router.refresh();
      })}
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {columns.map((c) => <Field key={c.name} c={c} value={values?.[c.name]} refs={refs} />)}
      </div>
      {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>Annuler</Button>
        <p className="ml-auto text-xs text-muted-foreground"><span className="text-destructive">*</span> champ obligatoire</p>
      </div>
    </form>
  );
}

export function ArchiveButton({ module, slug, id, archived, after }: { module: string; slug: string; id: string; archived: boolean; after: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button variant="outline" size="sm" disabled={pending}
      onClick={() => {
        if (!archived && !window.confirm("Archiver cet élément ? Il quittera les listes mais restera dans l'historique.")) return;
        start(async () => {
          const res = await archiveRecord(module, slug, id, archived);
          if (!res.ok) { toast.error(res.message); return; }
          toast.success(res.message);
          router.push(after);
          router.refresh();
        });
      }}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
      {archived ? "Restaurer" : "Archiver"}
    </Button>
  );
}
