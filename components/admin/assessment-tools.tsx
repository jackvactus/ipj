"use client";

import { Copy, FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { duplicateAssessment, importQuestions, type QuestionImport as Report } from "@/lib/actions/content-tools";

export function DuplicateAssessment({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const duplicate = () =>
    start(async () => {
      const { error, data } = await duplicateAssessment(id);
      if (error || !data) {
        toast.error(error ?? "La duplication a échoué.");
        return;
      }
      toast.success("Évaluation dupliquée, en brouillon.");
      router.push(`/admin/evaluations/${data.id}`);
    });
  return (
    <Button variant="outline" disabled={pending} onClick={duplicate}>
      {pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Copy aria-hidden className="mr-2 h-4 w-4" />}
      Dupliquer
    </Button>
  );
}

const EXAMPLE = "Quelle touche efface le caractère à gauche ? ; *Retour arrière ; Suppr ; Échap // Elle se trouve au-dessus de la touche Entrée.\nUn octet contient 8 bits. ; *Vrai ; Faux";

export function QuestionImport({ assessmentId }: { assessmentId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const result = await importQuestions(assessmentId, text);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setReport(result);
      if (result.created > 0) {
        toast.success(`${result.created} question${result.created > 1 ? "s" : ""} ajoutée${result.created > 1 ? "s" : ""}.`);
        setText("");
        router.refresh();
      }
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline"><FileUp aria-hidden className="mr-2 h-4 w-4" /> Importer des questions</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Importer des questions</DialogTitle>
          <DialogDescription>
            Une question par ligne, séparée de ses propositions par des points-virgules. Marquez chaque bonne réponse d&apos;un astérisque. Après « // », ajoutez l&apos;explication.
          </DialogDescription>
        </DialogHeader>
        <Textarea value={text} onChange={(event) => setText(event.target.value)} rows={9} placeholder={EXAMPLE} aria-label="Questions à importer" className="font-mono text-sm" />
        <Button disabled={pending || !text.trim()} onClick={submit}>
          {pending && <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" />} Ajouter les questions
        </Button>
        {report && report.failed.length > 0 && (
          <ul className="max-h-40 space-y-1 overflow-y-auto text-sm">
            {report.failed.map((f) => <li key={`${f.line}-${f.text}`}>Ligne {f.line} : {f.reason}</li>)}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
