"use client";

import { Reply, StickyNote } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { useAction } from "@/components/admin/use-action";
import { MessageToggle } from "@/components/app/message-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { deleteContactMessage, saveContactNote } from "@/lib/actions/administration";
import { formatDateTime } from "@/lib/format";

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  handled: boolean;
  note: string | null;
  created_at: string;
};

const quote = (m: ContactMessage) => m.message.split(/\r?\n/).map((line) => `> ${line}`).join("\n");

/** La réponse s'écrit dans la messagerie de l'équipe : le site n'envoie pas d'email lui-même. */
const replyLink = (m: ContactMessage) =>
  `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re : ${m.subject}`)}&body=${encodeURIComponent(`Bonjour ${m.name},\n\n\n\n${quote(m)}`)}`;

export function ContactCard({ message }: { message: ContactMessage }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(message.note ?? "");
  const { pending, run } = useAction();

  return (
    <li className="surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">{message.subject}</p>
          <p className="text-sm text-muted-foreground">
            {message.name} · <a href={`mailto:${message.email}`} className="underline">{message.email}</a> · {formatDateTime(message.created_at)}
          </p>
        </div>
        {message.handled ? <Badge variant="secondary">Traité</Badge> : <Badge className="bg-highlight text-highlight-foreground hover:bg-highlight">À traiter</Badge>}
      </div>
      <p className="mt-3 whitespace-pre-wrap">{message.message}</p>

      {message.note && !editing && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-accent/60 p-3 text-sm">
          <StickyNote aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {message.note}
        </p>
      )}
      {editing && (
        <div className="mt-3 space-y-2">
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="Note visible par l'équipe uniquement" aria-label="Note interne" />
          <Button size="sm" disabled={pending} onClick={() => run(() => saveContactNote(message.id, note), () => setEditing(false))}>Enregistrer la note</Button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button asChild size="sm"><a href={replyLink(message)}><Reply aria-hidden className="mr-1.5 h-4 w-4" /> Répondre</a></Button>
        <MessageToggle id={message.id} handled={message.handled} />
        <Button variant="outline" size="sm" onClick={() => setEditing(!editing)}><StickyNote aria-hidden className="mr-1.5 h-4 w-4" /> Note interne</Button>
        <ConfirmDelete label={message.subject} warning="Le message sera supprimé." onConfirm={() => deleteContactMessage(message.id)} />
      </div>
    </li>
  );
}
