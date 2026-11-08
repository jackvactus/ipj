"use client";

import { BookOpen, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Photo } from "@/components/ui/photo";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { deleteFormation, saveFormation, togglePublished } from "@/lib/actions/content";
import { PHOTO_KEYS, resolvePhotoKey } from "@/lib/content/photos";
import type { Formation } from "@/lib/types";

export function FormationDialog({ formation }: { formation?: Formation }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [title, setTitle] = useState(formation?.title ?? "");
  const [subtitle, setSubtitle] = useState(formation?.subtitle ?? "");
  const [description, setDescription] = useState(formation?.description ?? "");
  const [level, setLevel] = useState(formation?.level ?? "Débutant");
  const [hours, setHours] = useState(formation?.estimated_hours?.toString() ?? "");
  const [cover, setCover] = useState<string>(resolvePhotoKey(formation?.cover_image) ?? "");
  const [published, setPublished] = useState(formation?.is_published ?? false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {formation ? (
          <Button variant="ghost" size="icon" aria-label={`Modifier ${formation.title}`} title="Modifier"><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button><Plus aria-hidden className="mr-2 h-4 w-4" /> Nouvelle formation</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{formation ? "Modifier la formation" : "Nouvelle formation"}</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const { error } = await saveFormation({
                id: formation?.id,
                title,
                subtitle: subtitle || null,
                description: description || null,
                level: level || null,
                estimated_hours: hours.trim() === "" ? null : Number(hours),
                cover_image: cover || null,
                is_published: published,
              });
              if (error) {
                toast.error(error);
                return;
              }
              toast.success("Formation enregistrée.");
              setOpen(false);
              router.refresh();
            });
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="f-title">Titre</Label><Input id="f-title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label htmlFor="f-sub">Sous-titre</Label><Input id="f-sub" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="f-desc">Description</Label><Textarea id="f-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="f-level">Niveau</Label><Input id="f-level" value={level} onChange={(e) => setLevel(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="f-hours">Durée estimée (heures)</Label><Input id="f-hours" type="number" min={0} max={1000} value={hours} onChange={(e) => setHours(e.target.value)} /></div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="f-cover">Photo de couverture</Label>
            <select id="f-cover" value={cover} onChange={(e) => setCover(e.target.value)} className="h-10 w-full rounded-lg border bg-card px-3">
              <option value="">Aucune</option>
              {PHOTO_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2"><Switch checked={published} onCheckedChange={setPublished} /> Publiée</label>
          <Button type="submit" disabled={pending} className="w-full">Enregistrer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FormationCard({ formation, moduleCount }: { formation: Formation; moduleCount: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <li className="surface flex flex-col overflow-hidden sm:flex-row">
      <div className="relative min-h-36 bg-muted sm:w-52 sm:shrink-0">
        <Photo name={formation.cover_image} alt="" sizes="13rem" />
      </div>
      <div className="min-w-0 flex-1 p-5">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-xl font-bold">{formation.title}</span>
          {formation.is_published ? <Badge className="bg-success text-success-foreground hover:bg-success">Publiée</Badge> : <Badge variant="secondary">Brouillon</Badge>}
        </p>
        {formation.subtitle && <p className="font-bold text-muted-foreground">{formation.subtitle}</p>}
        <p className="mt-1 line-clamp-2 text-muted-foreground">{formation.description}</p>
        <p className="mt-1 text-sm text-muted-foreground">{moduleCount} module{moduleCount > 1 ? "s" : ""}{formation.level ? ` · ${formation.level}` : ""}</p>
        <div className="mt-3 flex flex-wrap items-center gap-1">
          <Button asChild variant="outline" size="sm"><Link href={`/admin/contenus?formation=${formation.slug}`}><BookOpen aria-hidden className="mr-1.5 h-4 w-4" /> Modules et leçons</Link></Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={pending}
            aria-label={formation.is_published ? `Dépublier ${formation.title}` : `Publier ${formation.title}`}
            title={formation.is_published ? "Dépublier" : "Publier"}
            onClick={() =>
              start(async () => {
                const { error } = await togglePublished("formations", formation.id, !formation.is_published);
                if (error) toast.error(error);
                router.refresh();
              })
            }
          >
            {formation.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
          </Button>
          <FormationDialog formation={formation} />
          <ConfirmDelete label={formation.title} warning="La formation et tout son contenu seront supprimés. C'est impossible si des étudiants y ont des résultats." onConfirm={() => deleteFormation(formation.id)} />
        </div>
      </div>
    </li>
  );
}
