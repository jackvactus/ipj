"use client";

import { Eye, EyeOff, Loader2, Pencil, Plus, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createResource, deleteResource, setResourcePublished, updateResource } from "@/lib/actions/content";
import { formatFileSize } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Resource } from "@/lib/types";

const MAX_SIZE = 50 * 1024 * 1024;
const SELECT = "h-10 w-full rounded-lg border bg-card px-3";

export type ResourceTargets = {
  modules: { id: string; title: string }[];
  lessons: { id: string; title: string; module_id: string }[];
};

function kindOf(mime: string): Resource["kind"] {
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  return "document";
}

async function uploadFile(file: File) {
  const safeName = file.name.normalize("NFD").replace(/[^\w.-]+/g, "-").slice(-80);
  const path = `${crypto.randomUUID()}/${safeName}`;
  const { error } = await createClient().storage.from("resources").upload(path, file, { contentType: file.type });
  return error ? null : path;
}

/** Ajoute une ressource, ou modifie et remplace une ressource existante. */
export function ResourceDialog({ resource, targets }: { resource?: Resource; targets: ResourceTargets }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [official, setOfficial] = useState(resource?.is_official_support ?? false);
  const [allowDownload, setAllowDownload] = useState(resource?.allow_download ?? true);
  const [audience, setAudience] = useState<Resource["audience"]>(resource?.audience ?? "all");
  const [moduleId, setModuleId] = useState(resource?.module_id ?? "");
  const [lessonId, setLessonId] = useState(resource?.lesson_id ?? "");

  const lessons = moduleId ? targets.lessons.filter((l) => l.module_id === moduleId) : targets.lessons;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File | null;
    const url = String(data.get("url") ?? "").trim();
    const hasFile = !!file && file.size > 0;

    if (!hasFile && !url && !resource?.storage_path) {
      toast.error("Choisissez un fichier ou indiquez une adresse.");
      return;
    }
    if (hasFile && file.size > MAX_SIZE) {
      toast.error("Le fichier dépasse la limite de 50 Mo.");
      return;
    }

    setBusy(true);
    let path = resource?.storage_path ?? null;
    if (hasFile) {
      path = await uploadFile(file);
      if (!path) {
        setBusy(false);
        toast.error("Le fichier n'a pas pu être envoyé. Ce format est peut-être refusé.");
        return;
      }
    }

    const useLink = !hasFile && !!url;
    const fields = {
      title: String(data.get("title") ?? ""),
      description: String(data.get("description") ?? "") || null,
      kind: hasFile ? kindOf(file.type) : useLink ? ("link" as const) : (resource?.kind ?? ("document" as const)),
      storage_path: useLink ? null : path,
      external_url: useLink ? url : null,
      file_size: hasFile ? file.size : useLink ? null : (resource?.file_size ?? null),
      mime_type: hasFile ? file.type : useLink ? null : (resource?.mime_type ?? null),
      is_official_support: official,
      module_id: moduleId || null,
      lesson_id: lessonId || null,
      allow_download: allowDownload,
      audience,
    };

    const { error } = resource ? await updateResource({ id: resource.id, ...fields }) : await createResource(fields);
    setBusy(false);
    if (error) {
      if (hasFile && path) await createClient().storage.from("resources").remove([path]);
      toast.error(error);
      return;
    }
    toast.success(resource ? "Ressource modifiée." : "Ressource ajoutée.");
    setOpen(false);
    if (!resource) form.reset();
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {resource ? (
          <Button variant="ghost" size="icon" aria-label={`Modifier ${resource.title}`} title="Modifier"><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button><Plus aria-hidden className="mr-2 h-4 w-4" /> Ajouter une ressource</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{resource ? "Modifier la ressource" : "Nouvelle ressource"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="r-title">Titre</Label><Input id="r-title" name="title" required maxLength={200} defaultValue={resource?.title} /></div>
          <div className="space-y-1.5"><Label htmlFor="r-desc">Description</Label><Textarea id="r-desc" name="description" rows={2} maxLength={2000} defaultValue={resource?.description ?? ""} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="r-file">{resource?.storage_path ? "Remplacer le fichier (50 Mo maximum)" : "Fichier (50 Mo maximum)"}</Label>
              <Input id="r-file" name="file" type="file" />
            </div>
            <div className="space-y-1.5"><Label htmlFor="r-url">Ou adresse d&apos;un site (https://)</Label><Input id="r-url" name="url" type="url" placeholder="https://" defaultValue={resource?.external_url ?? ""} /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="r-module">Module associé</Label>
              <select
                id="r-module"
                value={moduleId}
                onChange={(e) => {
                  setModuleId(e.target.value);
                  setLessonId("");
                }}
                className={SELECT}
              >
                <option value="">Aucun</option>
                {targets.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-lesson">Leçon associée</Label>
              <select id="r-lesson" value={lessonId} onChange={(e) => setLessonId(e.target.value)} className={SELECT}>
                <option value="">Aucune</option>
                {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-audience">Accès</Label>
            <select id="r-audience" value={audience} onChange={(e) => setAudience(e.target.value as Resource["audience"])} className={SELECT}>
              <option value="all">Tous les inscrits</option>
              <option value="staff">Équipe pédagogique uniquement</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2"><Switch checked={official} onCheckedChange={setOfficial} /> Support officiel</label>
            <label className="flex items-center gap-2"><Switch checked={allowDownload} onCheckedChange={setAllowDownload} /> Bouton de téléchargement</label>
          </div>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Upload aria-hidden className="mr-2 h-4 w-4" />}
            Enregistrer
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ResourceRow({ resource, targets, moduleTitle }: { resource: Resource; targets: ResourceTargets; moduleTitle?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <li className="flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-bold">
          <span className="truncate">{resource.title}</span>
          {resource.is_official_support && <Badge>Support officiel</Badge>}
          {resource.audience === "staff" && <Badge variant="outline">Équipe pédagogique</Badge>}
          {!resource.is_published && <Badge variant="secondary">Masquée</Badge>}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {resource.kind.toUpperCase()} {formatFileSize(resource.file_size)} {resource.external_url ?? ""}
          {moduleTitle ? ` · ${moduleTitle}` : ""}
          {resource.allow_download ? "" : " · sans bouton de téléchargement"}
        </p>
      </div>
      <span className="flex shrink-0 items-center">
        <Button
          variant="ghost"
          size="icon"
          disabled={pending}
          aria-label={resource.is_published ? "Masquer" : "Publier"}
          title={resource.is_published ? "Masquer" : "Publier"}
          onClick={() =>
            start(async () => {
              const { error } = await setResourcePublished(resource.id, !resource.is_published);
              if (error) toast.error(error);
              router.refresh();
            })
          }
        >
          {resource.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
        </Button>
        <ResourceDialog resource={resource} targets={targets} />
        <ConfirmDelete label={resource.title} warning="La ressource et son fichier seront supprimés." onConfirm={() => deleteResource(resource.id)} />
      </span>
    </li>
  );
}
