"use client";

import { KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useAction } from "@/components/admin/use-action";
import { Credentials } from "@/components/app/user-controls";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addUserNote, deleteAccount, deleteUserNote, grantAttempts, resetAccountPassword } from "@/lib/actions/administration";
import { formatDateTime } from "@/lib/format";

/** Donne un mot de passe provisoire sans passer par un email. */
export function TemporaryPassword({ userId, email }: { userId: string; email: string }) {
  const [password, setPassword] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const generate = () =>
    start(async () => {
      const result = await resetAccountPassword(userId);
      if (result.error) toast.error(result.error);
      else setPassword(result.password ?? null);
    });
  return (
    <div className="space-y-3">
      <Button variant="outline" disabled={pending} onClick={generate}>
        {pending ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound aria-hidden className="mr-2 h-4 w-4" />}
        Générer un mot de passe provisoire
      </Button>
      {password && <Credentials email={email} password={password} />}
    </div>
  );
}

export type UserNote = { id: string; body: string; created_at: string; profiles: { full_name: string; email: string } | null };

export function UserNotes({ userId, notes }: { userId: string; notes: UserNote[] }) {
  const [body, setBody] = useState("");
  const { pending, run } = useAction();
  return (
    <div className="space-y-3">
      <Textarea value={body} onChange={(event) => setBody(event.target.value)} rows={3} placeholder="Une information utile à l'équipe" aria-label="Nouvelle note" />
      <Button size="sm" disabled={pending || !body.trim()} onClick={() => run(() => addUserNote(userId, body), () => setBody(""))}>
        <Plus aria-hidden className="mr-1.5 h-4 w-4" /> Ajouter la note
      </Button>
      {notes.length > 0 && (
        <ul className="space-y-2">
          {notes.map((note) => (
            <li key={note.id} className="flex items-start gap-2 rounded-xl bg-muted/50 p-3">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap">{note.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{note.profiles?.full_name || note.profiles?.email || "Compte supprimé"} · {formatDateTime(note.created_at)}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Supprimer la note" disabled={pending} onClick={() => run(() => deleteUserNote(note.id, userId))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export type GrantRow = { id: string; title: string; max_attempts: number; used: number; extra: number };

export function AttemptGrants({ userId, assessments }: { userId: string; assessments: GrantRow[] }) {
  const { pending, run } = useAction();
  const [values, setValues] = useState<Record<string, string>>({});
  if (assessments.length === 0) return <p className="text-muted-foreground">Aucune évaluation n&apos;a de nombre de tentatives limité.</p>;
  return (
    <ul className="divide-y">
      {assessments.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="font-bold">{a.title}</p>
            <p className="text-sm text-muted-foreground">{a.used} tentative{a.used > 1 ? "s" : ""} sur {a.max_attempts + a.extra}{a.extra > 0 ? ` (dont ${a.extra} accordée${a.extra > 1 ? "s" : ""})` : ""}</p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={20}
              aria-label={`Tentatives supplémentaires pour ${a.title}`}
              value={values[a.id] ?? String(a.extra)}
              onChange={(event) => setValues({ ...values, [a.id]: event.target.value })}
              className="h-9 w-20"
            />
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => grantAttempts(userId, a.id, Number(values[a.id] ?? a.extra)))}>Enregistrer</Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** La suppression est définitive : il faut recopier l'adresse pour la confirmer. */
export function DeleteUser({ userId, email }: { userId: string; email: string }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [pending, start] = useTransition();
  const confirm = () =>
    start(async () => {
      const { error } = await deleteAccount(userId);
      if (error) {
        toast.error(error);
        return;
      }
      toast.success("Le compte a été supprimé.");
      router.push("/admin/utilisateurs");
      router.refresh();
    });
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive"><Trash2 aria-hidden className="mr-2 h-4 w-4" /> Supprimer ce compte</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer définitivement ce compte ?</AlertDialogTitle>
          <AlertDialogDescription>
            La progression, les résultats et les attestations de cette personne seront effacés. Cette action est définitive. Recopiez {email} pour confirmer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Adresse à recopier" autoComplete="off" />
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <Button variant="destructive" disabled={pending || typed.trim().toLowerCase() !== email.toLowerCase()} onClick={confirm}>Supprimer</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
