"use client";

import { Mail, Megaphone, Pencil, Pin, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { useAction } from "@/components/admin/use-action";
import { EmptyState } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/actions/administration";
import { formatDateTime } from "@/lib/format";

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: "all" | "students" | "staff";
  pinned: boolean;
  is_published: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
};

const AUDIENCES: Record<Announcement["audience"], string> = { all: "Tout le monde", students: "Les étudiants", staff: "L'équipe" };

/** Valeur attendue par un champ date et heure, à l'heure locale. */
function toLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const toIso = (value: string) => (value ? new Date(value).toISOString() : null);

function state(a: Announcement, now: number) {
  if (!a.is_published) return { label: "Brouillon", live: false };
  if (a.starts_at && new Date(a.starts_at).getTime() > now) return { label: "Programmée", live: false };
  if (a.ends_at && new Date(a.ends_at).getTime() <= now) return { label: "Terminée", live: false };
  return { label: "En cours", live: true };
}

function AnnouncementDialog({ announcement }: { announcement?: Announcement }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [audience, setAudience] = useState<Announcement["audience"]>(announcement?.audience ?? "all");
  const [pinned, setPinned] = useState(announcement?.pinned ?? false);
  const [published, setPublished] = useState(announcement?.is_published ?? true);
  const [starts, setStarts] = useState(toLocal(announcement?.starts_at ?? null));
  const [ends, setEnds] = useState(toLocal(announcement?.ends_at ?? null));
  const { pending, run } = useAction();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {announcement ? (
          <Button variant="ghost" size="icon" aria-label={`Modifier ${announcement.title}`} title="Modifier"><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button><Plus aria-hidden className="mr-2 h-4 w-4" /> Nouvelle annonce</Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{announcement ? "Modifier l'annonce" : "Nouvelle annonce"}</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => saveAnnouncement({
                id: announcement?.id, title, body, audience, pinned, is_published: published, starts_at: toIso(starts), ends_at: toIso(ends),
              }),
              () => setOpen(false),
            );
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="a-title">Titre</Label><Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} /></div>
          <div className="space-y-1.5"><Label htmlFor="a-body">Texte</Label><Textarea id="a-body" value={body} onChange={(e) => setBody(e.target.value)} rows={5} required maxLength={2000} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="a-audience">Destinataires</Label>
            <select id="a-audience" value={audience} onChange={(e) => setAudience(e.target.value as Announcement["audience"])} className="h-10 w-full rounded-lg border bg-card px-3">
              {(Object.keys(AUDIENCES) as Announcement["audience"][]).map((key) => <option key={key} value={key}>{AUDIENCES[key]}</option>)}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="a-start">Afficher à partir du</Label><Input id="a-start" type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="a-end">Retirer le</Label><Input id="a-end" type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} /></div>
          </div>
          <label className="flex items-center gap-2"><Switch checked={pinned} onCheckedChange={setPinned} /> Épingler en tête</label>
          <label className="flex items-center gap-2"><Switch checked={published} onCheckedChange={setPublished} /> Publiée</label>
          <Button type="submit" disabled={pending} className="w-full">Enregistrer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AnnouncementManager({ announcements }: { announcements: Announcement[] }) {
  const [now] = useState(() => Date.now());
  return (
    <>
      <div className="mb-4"><AnnouncementDialog /></div>
      {announcements.length === 0 ? (
        <EmptyState icon={Megaphone} title="Aucune annonce">Publiez une première information pour vos étudiants.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {announcements.map((a) => {
            const status = state(a, now);
            return (
              <li key={a.id} className="surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-bold">
                      {a.pinned && <Pin aria-label="Épinglée" className="h-4 w-4 text-highlight" />} {a.title}
                      <Badge variant={status.live ? "default" : "secondary"}>{status.label}</Badge>
                      <Badge variant="outline">{AUDIENCES[a.audience]}</Badge>
                    </p>
                    <p className="mt-2 whitespace-pre-wrap">{a.body}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {a.starts_at ? `À partir du ${formatDateTime(a.starts_at)}` : `Créée le ${formatDateTime(a.created_at)}`}
                      {a.ends_at ? `, jusqu'au ${formatDateTime(a.ends_at)}` : ""}
                    </p>
                  </div>
                  <span className="flex items-center">
                    <Button asChild variant="ghost" size="icon" aria-label={`Envoyer ${a.title} par email`} title="Envoyer par email">
                      <Link href={`/admin/emails/envoyer?annonce=${a.id}`} prefetch={false}><Mail className="h-4 w-4" /></Link>
                    </Button>
                    <AnnouncementDialog announcement={a} />
                    <ConfirmDelete label={a.title} warning="L'annonce sera retirée." onConfirm={() => deleteAnnouncement(a.id)} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
