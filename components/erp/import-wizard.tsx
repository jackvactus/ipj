"use client";

import { CheckCircle2, Database, FileSpreadsheet, Loader2, Upload, XCircle } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { loadReferences, runImport, type ImportResult } from "@/lib/actions/import";
import { autoMap, checkRows, fromGrid, IMPORT_TARGETS, parseCsv, parseJson, parseSqlDump, templateCsv, type Mapping, type Table } from "@/lib/erp/import";
import { fieldClass } from "@/lib/erp/styles";
import { cn } from "@/lib/utils";

const STEPS = ["Fichier", "Table et colonnes", "Validation", "Insertion"];

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

/** Assistant d'importation : fichier → correspondance → validation → insertion. */
export function ImportWizard({ caps }: { caps: string[] }) {
  const targets = useMemo(() => IMPORT_TARGETS.filter((t) => t.cap.some((c) => caps.includes(c)) || caps.includes("establishment.manage")), [caps]);
  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState("");
  const [sheets, setSheets] = useState<Record<string, Table>>({});
  const [sheet, setSheet] = useState("");
  const [targetKey, setTargetKey] = useState(targets[0]?.key ?? "");
  const [mapping, setMapping] = useState<Mapping>({});
  const [refs, setRefs] = useState<Record<string, Record<string, string>>>({});
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();
  const target = targets.find((t) => t.key === targetKey);
  const table = sheets[sheet];
  const checked = useMemo(() => (target && table && step >= 2 ? checkRows(target, table, mapping, refs) : []), [target, table, mapping, refs, step]);
  const good = checked.filter((r) => r.issues.length === 0);
  const bad = checked.filter((r) => r.issues.length > 0);

  const read = async (file: File) => {
    try {
      const ext = file.name.toLowerCase().split(".").pop();
      let found: Record<string, Table> = {};
      if (ext === "xlsx") {
        const { default: readXlsxFile } = await import("read-excel-file/browser");
        for (const s of await readXlsxFile(file)) found[s.sheet] = fromGrid(s.data as unknown[][]);
      } else if (ext === "json") found = { [file.name]: parseJson(await file.text()) };
      else if (ext === "sql") found = parseSqlDump(await file.text());
      else if (ext === "csv" || ext === "txt" || ext === "tsv") found = { [file.name]: parseCsv(await file.text()) };
      else { toast.error("Format non pris en charge : CSV, Excel (.xlsx), JSON ou export SQL (.sql)."); return; }
      const names = Object.keys(found).filter((k) => found[k].rows.length > 0);
      if (!names.length) { toast.error("Aucune ligne de données trouvée dans ce fichier."); return; }
      setFileName(file.name); setSheets(found); setSheet(names[0]); setResult(null);
      if (target) setMapping(autoMap(target, found[names[0]].headers));
      setStep(1);
    } catch (e) {
      toast.error(`Lecture impossible : ${(e as Error).message}`);
    }
  };

  const chooseTarget = (key: string) => {
    setTargetKey(key);
    const t = targets.find((x) => x.key === key);
    if (t && table) setMapping(autoMap(t, table.headers));
  };

  const validate = () => start(async () => {
    const r = await loadReferences(targetKey);
    if (!r.ok) { toast.error(r.message); return; }
    setRefs(r.refs ?? {});
    setStep(2);
  });

  const insert = () => start(async () => {
    const r = await runImport(targetKey, good.map((g) => ({ line: g.line, values: g.values })));
    setResult(r);
    setStep(3);
    if (r.ok) toast.success(r.message); else toast.error(r.message);
  });

  const errorReport = () => {
    const lines = [...bad.map((b) => [b.line, b.issues.map((i) => i.message).join(" | ")]), ...(result?.failed ?? []).map((f) => [f.line, f.message])];
    download("erreurs-importation.csv", `﻿Ligne;Problème\n${lines.map((l) => `${l[0]};"${String(l[1]).replace(/"/g, '""')}"`).join("\n")}\n`);
  };

  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-bold", i === step ? "border-primary bg-primary/10 text-primary" : i < step ? "bg-muted/60 text-foreground" : "bg-muted/30 text-muted-foreground")}>
            <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs", i <= step ? "bg-primary text-primary-foreground" : "bg-muted")}>{i + 1}</span>{s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section className="rounded-xl border bg-muted/40 p-5 sm:p-7">
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-primary/30 bg-card/60 px-6 py-10 text-center transition-colors hover:border-primary/60"
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void read(f); }}>
            <Upload aria-hidden className="h-9 w-9 text-primary" />
            <span className="text-base font-bold">Déposez un fichier ou cliquez pour le choisir</span>
            <span className="max-w-lg text-sm text-muted-foreground">CSV (séparateur ; , ou tabulation), Excel .xlsx (chaque feuille), JSON, ou export de base de données .sql (MySQL, PostgreSQL, SQLite : instructions INSERT, rien n’est exécuté).</span>
            <input type="file" accept=".csv,.tsv,.txt,.xlsx,.json,.sql" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ""; }} />
          </label>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">Modèle à remplir :</span>
            <select className={cn(fieldClass, "w-auto")} value={targetKey} onChange={(e) => setTargetKey(e.target.value)}>
              {targets.map((t) => <option key={t.key} value={t.key}>{t.group} · {t.label}</option>)}
            </select>
            <Button variant="outline" size="sm" onClick={() => target && download(`modele-${target.key.replace("/", "-")}.csv`, templateCsv(target))}>
              <FileSpreadsheet aria-hidden className="h-4 w-4" /> Télécharger le modèle CSV
            </Button>
          </div>
        </section>
      )}

      {step >= 1 && table && target && (
        <section className="rounded-xl border bg-muted/40 p-4 sm:p-6">
          <div className="flex flex-wrap items-end gap-3">
            <p className="mr-auto text-sm"><Database aria-hidden className="mr-1 inline h-4 w-4 text-primary" /><b>{fileName}</b> · {table.rows.length} ligne(s), {table.headers.length} colonne(s)</p>
            {Object.keys(sheets).length > 1 && (
              <label className="text-sm font-semibold">Feuille / table source
                <select className={cn(fieldClass, "mt-1")} value={sheet} disabled={step > 1} onChange={(e) => { setSheet(e.target.value); setMapping(autoMap(target, sheets[e.target.value].headers)); }}>
                  {Object.keys(sheets).map((k) => <option key={k} value={k}>{k} ({sheets[k].rows.length})</option>)}
                </select>
              </label>
            )}
            <label className="text-sm font-semibold">Table de destination
              <select className={cn(fieldClass, "mt-1")} value={targetKey} disabled={step > 1} onChange={(e) => chooseTarget(e.target.value)}>
                {targets.map((t) => <option key={t.key} value={t.key}>{t.group} · {t.label}</option>)}
              </select>
            </label>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{target.description}</p>
          {step === 1 && (
            <>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {target.fields.map((f) => (
                  <label key={f.name} className={cn("rounded-lg border bg-card p-3 text-sm", f.required && !mapping[f.name] && "border-destructive/60")}>
                    <span className="font-bold">{f.label}{f.required && <span className="text-destructive"> *</span>}</span>
                    <select className={cn(fieldClass, "mt-1.5")} value={mapping[f.name] ?? ""} onChange={(e) => setMapping((m) => ({ ...m, [f.name]: e.target.value || null }))}>
                      <option value="">— Ne pas importer —</option>
                      {table.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                    {mapping[f.name] && <span className="mt-1 block truncate text-xs text-muted-foreground">Ex. : {table.rows.slice(0, 3).map((r) => r[table.headers.indexOf(mapping[f.name]!)]).filter(Boolean).join(" · ") || "(vide)"}</span>}
                  </label>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setStep(0)}>Changer de fichier</Button>
                <Button disabled={pending || target.fields.some((f) => f.required && !mapping[f.name])} onClick={validate}>
                  {pending && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />} Valider les données
                </Button>
              </div>
            </>
          )}
        </section>
      )}

      {step === 2 && (
        <section className="rounded-xl border bg-muted/40 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-sm font-bold text-success"><CheckCircle2 aria-hidden className="h-4 w-4" />{good.length} prête(s)</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/15 px-3 py-1 text-sm font-bold text-destructive"><XCircle aria-hidden className="h-4 w-4" />{bad.length} à corriger</span>
            {bad.length > 0 && <Button variant="outline" size="sm" onClick={errorReport}>Télécharger les erreurs</Button>}
          </div>
          {bad.length > 0 && (
            <ul className="mt-4 max-h-72 space-y-1 overflow-y-auto rounded-lg border bg-card p-3 text-sm">
              {bad.slice(0, 200).map((b) => <li key={b.line}><b>Ligne {b.line}</b> : {b.issues.map((i) => i.message).join(" · ")}</li>)}
            </ul>
          )}
          <div className="mt-4 overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/60"><tr>{["Ligne", ...target!.fields.filter((f) => mapping[f.name]).map((f) => f.label)].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 text-left font-bold">{h}</th>)}</tr></thead>
              <tbody>
                {checked.slice(0, 15).map((r) => (
                  <tr key={r.line} className={cn("border-t", r.issues.length && "bg-destructive/5")}>
                    <td className="px-3 py-1.5 font-mono">{r.line}</td>
                    {target!.fields.filter((f) => mapping[f.name]).map((f) => <td key={f.name} className={cn("whitespace-nowrap px-3 py-1.5", r.issues.some((i) => i.field === f.name) && "font-bold text-destructive")}>{f.ref ? table!.rows[r.line - 2]?.[table!.headers.indexOf(mapping[f.name]!)] : String(r.values[f.name] ?? "")}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setStep(1)}>Revoir les colonnes</Button>
            <Button disabled={pending || good.length === 0} onClick={insert}>
              {pending && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />} Insérer {good.length} ligne(s){bad.length ? " (les lignes en erreur sont ignorées)" : ""}
            </Button>
          </div>
        </section>
      )}

      {step === 3 && result && (
        <section className="rounded-xl border bg-muted/40 p-5 sm:p-7">
          <p className="text-lg font-bold">{result.message}</p>
          {result.failed.length > 0 && (
            <ul className="mt-3 max-h-60 space-y-1 overflow-y-auto rounded-lg border bg-card p-3 text-sm">
              {result.failed.map((f) => <li key={f.line}><b>Ligne {f.line}</b> : {f.message}</li>)}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {(result.failed.length > 0 || bad.length > 0) && <Button variant="outline" onClick={errorReport}>Télécharger le rapport d’erreurs</Button>}
            <Button onClick={() => { setStep(0); setSheets({}); setResult(null); }}>Nouvelle importation</Button>
          </div>
        </section>
      )}
    </div>
  );
}
