"use client";

import { AlignLeft, Archive, ArchiveRestore, CalendarDays, Calculator, FileText, Loader2, ToggleRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { AffixInput, CheckCard, FormActions, FormError, FormField, FormSection, unitOf, type Span } from "@/components/erp/form-kit";
import { Button } from "@/components/ui/button";
import { archiveRecord, saveRecord } from "@/lib/actions/erp";
import { columnLabel, valueLabel, WEEKDAYS } from "@/lib/erp/labels";
import type { Column } from "@/lib/erp/resources";
import { fieldClass } from "@/lib/erp/styles";
import { cn } from "@/lib/utils";

export type RefOptions = Record<string, { id: string; label: string }[]>;

const LONG = /(description|notes?|content|body|comment|reason|motive|remark|address|summary|objectives|treatment|symptoms|allergies|instructions|purpose|details|message|text|observations|conditions|minutes|history|treatments|care|strengths|improvements|follow_up|answer|review_note)$/;
const NUMERIC = ["integer", "bigint", "smallint", "numeric"];
const SHORT = /^(code|matricule|number|plate|isbn|barcode|tag|serial_number|bed_number|badge_number|staff_number|prefix|blood_group|sex|unit|floor|shelf|echelon|grade|position)$/;

type Group = "main" | "amounts" | "dates" | "options" | "details";
const GROUPS: Record<Group, { title: string; description: string; icon: React.ReactNode }> = {
  main: { title: "Informations principales", description: "Identification et rattachements de l’élément.", icon: <FileText /> },
  amounts: { title: "Montants et quantités", description: "Montants entiers en francs CFA, sans décimales ni espaces obligatoires.", icon: <Calculator /> },
  dates: { title: "Dates et horaires", description: "Au format jour/mois/année ; l’heure suit le fuseau de l’établissement.", icon: <CalendarDays /> },
  options: { title: "Options", description: "Cochez ce qui s’applique.", icon: <ToggleRight /> },
  details: { title: "Notes et précisions", description: "Texte libre, visible sur la fiche.", icon: <AlignLeft /> },
};

const isLong = (c: Column) => c.type === "text" && (LONG.test(c.name) || (c.max ?? 0) > 300);
function groupOf(c: Column): Group {
  if (c.type === "boolean") return "options";
  if (["date", "timestamptz", "time"].includes(c.type)) return "dates";
  if (NUMERIC.includes(c.type) && !c.ref && c.name !== "weekday") return "amounts";
  if (isLong(c) || c.type === "text[]") return "details";
  return "main";
}
function spanOf(c: Column): Span {
  if (isLong(c) || c.type === "text[]") return 12;
  if (["date", "timestamptz", "time"].includes(c.type) || NUMERIC.includes(c.type) || SHORT.test(c.name) || c.name === "color" || c.name === "weekday") return 4;
  if (c.options && c.options.length <= 3) return 4;
  return 6;
}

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
  const span = spanOf(c);
  if (c.type === "boolean") return <CheckCard id={id} name={c.name} label={columnLabel(c.name)} defaultChecked={Boolean(value)} span={6} />;
  let control: React.ReactNode;
  let hint: string | undefined;
  if (c.ref) {
    const options = refs[c.name] ?? [];
    control = (
      <select id={id} name={c.name} defaultValue={value == null ? "" : String(value)} required={c.required} className={fieldClass}>
        <option value="">{c.required ? "Choisir…" : "Aucun"}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    );
    if (options.length === 0) hint = "Aucun élément disponible : créez-le d’abord dans le module concerné.";
  } else if (c.options?.length) {
    control = (
      <select id={id} name={c.name} defaultValue={value == null ? (c.required ? c.options[0] : "") : String(value)} required={c.required} className={fieldClass}>
        {!c.required && <option value="">{value == null ? "Valeur par défaut" : "—"}</option>}
        {c.options.map((o) => <option key={o} value={o}>{valueLabel(o)}</option>)}
      </select>
    );
  } else if (c.name === "weekday") {
    control = (
      <select id={id} name={c.name} defaultValue={value == null ? "1" : String(value)} className={fieldClass}>
        {WEEKDAYS.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
      </select>
    );
  } else if (isLong(c)) {
    control = <textarea id={id} name={c.name} defaultValue={inputValue(c, value)} required={c.required} maxLength={c.max} rows={4} className={cn(fieldClass, "h-auto min-h-[96px] resize-y py-2 leading-relaxed")} />;
    if (c.max) hint = `${c.max} caractères au maximum.`;
  } else if (NUMERIC.includes(c.type)) {
    control = <AffixInput id={id} name={c.name} inputMode="decimal" defaultValue={inputValue(c, value)} required={c.required} suffix={unitOf(c.name)} placeholder="0" />;
  } else if (c.name === "color") {
    control = <input id={id} name={c.name} type="color" defaultValue={inputValue(c, value) || "#0E5A47"} className={cn(fieldClass, "cursor-pointer p-1.5")} />;
  } else {
    const type = c.type === "date" ? "date" : c.type === "timestamptz" ? "datetime-local" : c.type === "time" ? "time" : c.name.includes("email") ? "email" : c.name.includes("phone") ? "tel" : /url$/.test(c.name) ? "url" : "text";
    const placeholder = c.type === "text[]" ? "Séparer par des virgules" : type === "tel" ? "+228 90 00 00 00" : type === "email" ? "nom@exemple.tg" : type === "url" ? "https://…" : undefined;
    control = <input id={id} name={c.name} type={type} defaultValue={inputValue(c, value)} required={c.required} maxLength={c.max} placeholder={placeholder} className={cn(fieldClass, SHORT.test(c.name) && "font-mono")} />;
  }
  return <FormField label={columnLabel(c.name)} htmlFor={id} required={c.required} hint={hint} span={span}>{control}</FormField>;
}

/** Formulaire générique de création ou de modification, en sections alignées. */
export function RecordForm({ module, slug, id, columns, values, refs, after }: {
  module: string; slug: string; id: string | null; columns: Column[]; values?: Record<string, unknown>; refs: RefOptions; after: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const order: Group[] = ["main", "amounts", "dates", "options", "details"];
  const groups = order.map((g) => ({ g, cols: columns.filter((c) => groupOf(c) === g) })).filter((x) => x.cols.length > 0);
  const single = columns.length <= 4 || groups.length === 1;

  return (
    <form
      onChange={() => setDirty(true)}
      action={(form) => start(async () => {
        setError(null);
        const res = await saveRecord(module, slug, id, form);
        if (!res.ok) { setError(res.message ?? "Échec."); toast.error(res.message); return; }
        setDirty(false);
        toast.success(res.message);
        router.push(after.replace(":id", res.id ?? ""));
        router.refresh();
      })}
    >
      {single ? (
        <FormSection title={id ? "Modifier les informations" : "Informations"} description="Les règles métier sont vérifiées à l’enregistrement." icon={<FileText />}>
          {columns.map((c) => <Field key={c.name} c={c} value={values?.[c.name]} refs={refs} />)}
        </FormSection>
      ) : groups.map(({ g, cols }) => (
        <FormSection key={g} title={GROUPS[g].title} description={GROUPS[g].description} icon={GROUPS[g].icon}>
          {cols.map((c) => <Field key={c.name} c={c} value={values?.[c.name]} refs={refs} />)}
        </FormSection>
      ))}
      <FormError message={error} />
      <FormActions pending={pending} dirty={dirty} submitLabel={id ? "Enregistrer les modifications" : "Créer"} onCancel={() => router.back()} />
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
