"use client";

import { MessageSquare, Settings2, UserCheck, UserX, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAction } from "@/components/admin/use-action";
import { UserControls } from "@/components/app/user-controls";
import { UserAvatar } from "@/components/app/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { assignStudents, broadcastMessage, updateAccounts } from "@/lib/actions/administration";
import { formatDate, ROLE_LABELS } from "@/lib/format";
import type { Profile, Role } from "@/lib/types";

type Teacher = Pick<Profile, "id" | "full_name" | "email">;

/** Liste des comptes, avec sélection multiple et actions groupées. */
export function UserList({
  users, teachers, currentUserId, filieres = {},
}: { users: Profile[]; teachers: Teacher[]; currentUserId: string; filieres?: Record<string, string> }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState("");
  const { pending, run } = useAction();

  const list = useMemo(() => [...selected], [selected]);
  const allChecked = users.length > 0 && users.every((u) => selected.has(u.id));

  const toggle = (id: string, value: boolean) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });

  const clear = () => setSelected(new Set());

  return (
    <>
      {selected.size > 0 && (
        <div className="surface sticky top-[4.75rem] z-20 mb-3 flex flex-wrap items-center gap-2 border-primary/30 p-3 animate-fade-in">
          <p className="mr-1 font-bold">{selected.size} sélectionné{selected.size > 1 ? "s" : ""}</p>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateAccounts(list, { is_active: true }), clear)}>
            <UserCheck aria-hidden className="mr-1.5 h-4 w-4" /> Activer
          </Button>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => updateAccounts(list, { is_active: false }), clear)}>
            <UserX aria-hidden className="mr-1.5 h-4 w-4" /> Désactiver
          </Button>
          <select
            aria-label="Changer le rôle de la sélection"
            disabled={pending}
            value=""
            onChange={(event) => {
              const role = event.target.value as Role;
              if (role) run(() => updateAccounts(list, { role }), clear);
            }}
            className="h-9 rounded-lg border bg-card px-2 text-sm"
          >
            <option value="">Changer le rôle…</option>
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
          {teachers.length > 0 && (
            <select
              aria-label="Attribuer la sélection à un enseignant"
              disabled={pending}
              value=""
              onChange={(event) => {
                const value = event.target.value;
                if (value) run(() => assignStudents(list, value === "none" ? null : value), clear);
              }}
              className="h-9 rounded-lg border bg-card px-2 text-sm"
            >
              <option value="">Attribuer à…</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email}</option>)}
              <option value="none">Aucun enseignant</option>
            </select>
          )}
          <Button size="sm" variant="outline" disabled={pending} onClick={() => setWriting(true)}>
            <MessageSquare aria-hidden className="mr-1.5 h-4 w-4" /> Écrire
          </Button>
          <Button size="sm" variant="ghost" onClick={clear} className="ml-auto"><X aria-hidden className="mr-1 h-4 w-4" /> Annuler</Button>
        </div>
      )}

      <ul className="surface divide-y">
        {users.length > 0 && (
          <li className="flex items-center gap-3 px-4 py-2.5 text-sm text-muted-foreground">
            <Checkbox
              checked={allChecked}
              aria-label="Tout sélectionner sur cette page"
              onCheckedChange={(value) => setSelected(value ? new Set(users.map((u) => u.id)) : new Set())}
            />
            Tout sélectionner sur cette page
          </li>
        )}
        {users.map((u) => (
          <li key={u.id} className="flex flex-col gap-3 p-4 transition-colors hover:bg-accent/30 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Checkbox checked={selected.has(u.id)} aria-label={`Sélectionner ${u.email}`} onCheckedChange={(value) => toggle(u.id, value === true)} />
              <UserAvatar name={u.full_name || u.email} url={null} className="h-10 w-10 text-sm" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  <Link prefetch={false} href={`/admin/utilisateurs/${u.id}`} className="truncate hover:underline">{u.full_name || "Sans nom"}</Link>
                  {!u.is_active && <Badge variant="destructive">Désactivé</Badge>}
                  {u.id === currentUserId && <Badge variant="secondary">Vous</Badge>}
                  {filieres[u.id] && <Badge variant="outline" className="font-normal">{filieres[u.id]}</Badge>}
                </p>
                <p className="truncate text-sm text-muted-foreground">{u.email} · inscrit le {formatDate(u.created_at)}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <UserControls user={u} currentUserId={currentUserId} />
              <Button asChild variant="ghost" size="sm"><Link prefetch={false} href={`/admin/utilisateurs/${u.id}`}><Settings2 aria-hidden className="mr-1.5 h-4 w-4" /> Gérer</Link></Button>
            </div>
          </li>
        ))}
        {users.length === 0 && <li className="p-8 text-center text-muted-foreground">Aucun utilisateur trouvé.</li>}
      </ul>

      <Dialog open={writing} onOpenChange={setWriting}>
        <DialogContent>
          <DialogHeader><DialogTitle>Écrire à {selected.size} personne{selected.size > 1 ? "s" : ""}</DialogTitle></DialogHeader>
          <Textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={6} placeholder="Votre message" aria-label="Votre message" />
          <Button
            disabled={pending || !message.trim()}
            onClick={() =>
              run(() => broadcastMessage(list, message), () => {
                setWriting(false);
                setMessage("");
                clear();
              })
            }
          >
            Envoyer
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
