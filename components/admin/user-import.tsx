"use client";

import { CheckCircle2, Download, FileUp, Loader2, TriangleAlert, Upload } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { importAccounts, type ImportReport } from "@/lib/actions/administration";
import { ROLE_LABELS } from "@/lib/format";

const EXAMPLE = "Marie Dupont ; marie.dupont@exemple.fr ; étudiant\nPaul Martin ; paul.martin@exemple.fr ; enseignant";

/** Fichier des identifiants créés : le seul moment où les mots de passe sont disponibles. */
function download(report: ImportReport) {
  const lines = ["Nom;Email;Rôle;Mot de passe provisoire", ...report.created.map((u) => [u.name, u.email, ROLE_LABELS[u.role], u.password].join(";"))];
  const url = URL.createObjectURL(new Blob([`﻿${lines.join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "comptes-crees.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function UserImport() {
  const [text, setText] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 200_000) {
      toast.error("Le fichier est trop volumineux.");
      return;
    }
    setText(await file.text());
  };

  const submit = () =>
    start(async () => {
      const { error, ...result } = await importAccounts(text);
      if (error) {
        toast.error(error);
        return;
      }
      setReport(result);
      if (result.created.length > 0) setText("");
    });

  return (
    <div className="space-y-6">
      <div className="surface p-5 sm:p-6">
        <p className="font-bold">Une personne par ligne : nom, adresse email, rôle</p>
        <p className="text-sm text-muted-foreground">Le rôle est facultatif (étudiant par défaut). Le point-virgule, la virgule et la tabulation sont acceptés. Jusqu&apos;à 200 comptes à la fois.</p>
        <Textarea value={text} onChange={(event) => setText(event.target.value)} rows={9} placeholder={EXAMPLE} aria-label="Liste des personnes" className="mt-3 font-mono text-sm" />
        <input ref={input} type="file" accept=".csv,.txt,text/csv,text/plain" className="hidden" onChange={(event) => pick(event.target.files?.[0])} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => input.current?.click()}><FileUp aria-hidden className="mr-2 h-4 w-4" /> Choisir un fichier CSV</Button>
          <Button disabled={pending || !text.trim()} onClick={submit}>
            {pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Upload aria-hidden className="mr-2 h-4 w-4" />}
            Créer les comptes
          </Button>
        </div>
      </div>

      {report && (
        <div className="surface p-5 sm:p-6 animate-fade-up">
          <p className="flex items-center gap-2 text-lg font-bold">
            <CheckCircle2 aria-hidden className="h-5 w-5 text-success" /> {report.created.length} compte{report.created.length > 1 ? "s" : ""} créé{report.created.length > 1 ? "s" : ""}
          </p>
          {report.created.length > 0 && (
            <>
              <p className="mt-1 text-sm text-muted-foreground">Téléchargez les identifiants maintenant : les mots de passe ne seront plus jamais affichés.</p>
              <Button className="mt-3" onClick={() => download(report)}><Download aria-hidden className="mr-2 h-4 w-4" /> Télécharger les identifiants</Button>
            </>
          )}
          {report.failed.length > 0 && (
            <div className="mt-5">
              <p className="flex items-center gap-2 font-bold text-warning"><TriangleAlert aria-hidden className="h-4 w-4" /> {report.failed.length} ligne{report.failed.length > 1 ? "s" : ""} non traitée{report.failed.length > 1 ? "s" : ""}</p>
              <ul className="mt-2 space-y-1 text-sm">
                {report.failed.map((f) => <li key={`${f.line}-${f.text}`}>Ligne {f.line} : <span className="text-muted-foreground">{f.text}</span> — {f.reason}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
