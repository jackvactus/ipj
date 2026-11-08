"use client";

import { MessageSquarePlus, Radio, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { broadcastMessage } from "@/lib/actions/administration";
import { ROLE_LABELS } from "@/lib/format";
import type { Role } from "@/lib/types";
import { fold } from "@/lib/utils";

export type Contact = { id: string; name: string; role: Role };

export function NewConversation({ contacts }: { contacts: Contact[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const needle = fold(query.trim());
    return contacts.filter((c) => !needle || fold(`${c.name} ${ROLE_LABELS[c.role]}`).includes(needle)).slice(0, 60);
  }, [contacts, query]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button><MessageSquarePlus aria-hidden className="mr-2 h-4 w-4" /> Nouveau message</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>À qui voulez-vous écrire ?</DialogTitle>
          <DialogDescription>Choisissez un destinataire pour ouvrir la conversation.</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher" aria-label="Rechercher un destinataire" className="pl-9" />
        </div>
        <ul className="no-scrollbar max-h-72 overflow-y-auto">
          {shown.map((contact) => (
            <li key={contact.id}>
              <button type="button" onClick={() => router.push(`/messagerie/${contact.id}`)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent/60">
                <span className="truncate font-bold">{contact.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{ROLE_LABELS[contact.role]}</span>
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="py-6 text-center text-muted-foreground">Aucun destinataire disponible.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

const TARGETS = { students: "Tous les étudiants", teachers: "Tous les enseignants", everyone: "Tout le monde" } as const;

/** Le même message, déposé dans la messagerie de chaque destinataire. */
export function Broadcast() {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<keyof typeof TARGETS>("students");
  const [body, setBody] = useState("");
  const { pending, run } = useAction();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline"><Radio aria-hidden className="mr-2 h-4 w-4" /> Message groupé</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Message groupé</DialogTitle>
          <DialogDescription>Chaque personne le reçoit dans sa messagerie et peut y répondre.</DialogDescription>
        </DialogHeader>
        <select value={target} onChange={(event) => setTarget(event.target.value as keyof typeof TARGETS)} aria-label="Destinataires" className="h-10 w-full rounded-lg border bg-card px-3">
          {(Object.keys(TARGETS) as (keyof typeof TARGETS)[]).map((key) => <option key={key} value={key}>{TARGETS[key]}</option>)}
        </select>
        <Textarea value={body} onChange={(event) => setBody(event.target.value)} rows={6} maxLength={4000} placeholder="Votre message" aria-label="Votre message" />
        <Button
          disabled={pending || !body.trim()}
          onClick={() =>
            run(() => broadcastMessage(target, body), () => {
              setOpen(false);
              setBody("");
            })
          }
        >
          Envoyer
        </Button>
      </DialogContent>
    </Dialog>
  );
}
