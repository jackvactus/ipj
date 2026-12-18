"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { callRpc } from "@/lib/actions/erp";
import { fieldClass } from "@/lib/erp/styles";

export function JustifyButton({ entryId }: { entryId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Justifier
      </Button>
    );
  }
  return (
    <form
      className="mt-2 flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim().length < 3) { toast.error("Indiquez le motif de l’absence."); return; }
        start(async () => {
          const r = await callRpc("submit_justification", { p_entry: entryId, p_reason: reason.trim() }, "/erp/famille");
          if (!r.ok) { toast.error(r.message); return; }
          toast.success("Justificatif envoyé à la scolarité.");
          setOpen(false);
          router.refresh();
        });
      }}
    >
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Ex. Rendez-vous médical"
        className={fieldClass + " max-w-xs"}
        required
      />
      <Button size="sm" disabled={pending}>Envoyer</Button>
      <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>Annuler</Button>
    </form>
  );
}

export function FamilyActions({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [docKind, setDocKind] = useState("certificat_scolarite");
  const [docMotive, setDocMotive] = useState("");
  const [apptSubject, setApptSubject] = useState("");
  const [apptDate, setApptDate] = useState("");
  const [apptNotes, setApptNotes] = useState("");

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form
        className="space-y-3 rounded-lg border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await callRpc(
              "request_document",
              { p_student: studentId, p_kind: docKind, p_motive: docMotive.trim() || "Demande famille" },
              "/erp/famille",
            );
            if (!r.ok) { toast.error(r.message); return; }
            toast.success("Demande de document transmise au secrétariat.");
            setDocMotive("");
            router.refresh();
          });
        }}
      >
        <h3 className="font-bold">Demander un document officiel</h3>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Type de document</label>
          <select value={docKind} onChange={(e) => setDocKind(e.target.value)} className={fieldClass}>
            <option value="certificat_scolarite">Certificat de scolarité</option>
            <option value="attestation_inscription">Attestation d’inscription</option>
            <option value="attestation_frequentation">Attestation de fréquentation</option>
            <option value="attestation_reussite">Attestation de réussite</option>
            <option value="certificat_transfert">Certificat de transfert</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Motif (facultatif)</label>
          <input value={docMotive} onChange={(e) => setDocMotive(e.target.value)} placeholder="Ex. Dossier d’allocations" className={fieldClass} />
        </div>
        <Button size="sm" disabled={pending}>Envoyer la demande</Button>
      </form>

      <form
        className="space-y-3 rounded-lg border bg-card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!apptSubject.trim()) { toast.error("Indiquez l’objet du rendez-vous."); return; }
          start(async () => {
            const r = await callRpc(
              "request_appointment",
              { p_student: studentId, p_subject: apptSubject.trim(), p_wished: apptDate || null, p_notes: apptNotes.trim() || "" },
              "/erp/famille",
            );
            if (!r.ok) { toast.error(r.message); return; }
            toast.success("Demande de rendez-vous enregistrée.");
            setApptSubject("");
            setApptDate("");
            setApptNotes("");
            router.refresh();
          });
        }}
      >
        <h3 className="font-bold">Demander un rendez-vous</h3>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-muted-foreground">Objet</label>
          <input value={apptSubject} onChange={(e) => setApptSubject(e.target.value)} placeholder="Ex. Point sur les résultats en mathématiques" className={fieldClass} required />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Date souhaitée</label>
            <input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} className={fieldClass} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">Précisions</label>
            <input value={apptNotes} onChange={(e) => setApptNotes(e.target.value)} placeholder="Disponibilités..." className={fieldClass} />
          </div>
        </div>
        <Button size="sm" disabled={pending}>Demander le rendez-vous</Button>
      </form>
    </div>
  );
}

export function PollVote({ pollId, options, voted }: { pollId: string; options: string[]; voted: number | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {options.map((opt, idx) => (
        <Button
          key={opt}
          size="sm"
          variant={voted === idx ? "default" : "outline"}
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await callRpc("vote_poll", { p_poll: pollId, p_choice: idx }, "/erp/famille");
              if (!r.ok) { toast.error(r.message); return; }
              toast.success("Vote enregistré.");
              router.refresh();
            })
          }
        >
          {opt}
        </Button>
      ))}
    </div>
  );
}
