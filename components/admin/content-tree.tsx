"use client";

import { ArrowDown, ArrowUp, CheckCheck, ChevronRight, Copy, Eye, EyeOff, FilePlus2, FolderPlus, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createLesson, deleteItem, moveItem, saveChapter, saveModule, togglePublished, type Result } from "@/lib/actions/content";
import { duplicateLesson, setModulePublished } from "@/lib/actions/content-tools";
import { ILLUSTRATION_KEYS } from "@/lib/content/illustration-keys";
import { PHOTO_KEYS, resolvePhotoKey } from "@/lib/content/photos";
import type { ChapterOutline, LessonSummary, ModuleOutline } from "@/lib/types";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<Result>, after?: () => void) =>
    start(async () => {
      const { error } = await action();
      if (error) toast.error(error);
      else after?.();
      router.refresh();
    });
  return { pending, run };
}

function RowActions({
  table, id, published, title, warning, editor,
}: {
  table: "modules" | "chapters" | "lessons";
  id: string;
  published: boolean;
  title: string;
  warning: string;
  editor: React.ReactNode;
}) {
  const { pending, run } = useRun();
  return (
    <span className="flex shrink-0 items-center">
      <Button variant="ghost" size="icon" disabled={pending} aria-label={`Monter ${title}`} title="Monter" onClick={() => run(() => moveItem(table, id, "up"))}>
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" disabled={pending} aria-label={`Descendre ${title}`} title="Descendre" onClick={() => run(() => moveItem(table, id, "down"))}>
        <ArrowDown className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        disabled={pending}
        aria-label={published ? `Dépublier ${title}` : `Publier ${title}`}
        title={published ? "Dépublier" : "Publier"}
        onClick={() => run(() => togglePublished(table, id, !published))}
      >
        {published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
      </Button>
      {editor}
      <ConfirmDelete label={title} warning={warning} onConfirm={() => deleteItem(table, id)} />
    </span>
  );
}

export function ModuleDialog({ module: m, formationId }: { module?: ModuleOutline; formationId: string }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useRun();
  const [title, setTitle] = useState(m?.title ?? "");
  const [description, setDescription] = useState(m?.description ?? "");
  const [objectives, setObjectives] = useState(m?.objectives.join("\n") ?? "");
  const [illustration, setIllustration] = useState(m?.illustration ?? "computer-setup");
  const [cover, setCover] = useState<string>(resolvePhotoKey(m?.cover_image) ?? "");
  const [published, setPublished] = useState(m?.is_published ?? false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {m ? (
          <Button variant="ghost" size="icon" aria-label={`Modifier ${m.title}`} title="Modifier"><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button><FolderPlus aria-hidden className="mr-2 h-4 w-4" /> Nouveau module</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{m ? "Modifier le module" : "Nouveau module"}</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () =>
                saveModule({
                  id: m?.id,
                  formation_id: formationId,
                  title,
                  description: description || null,
                  objectives: objectives.split("\n").map((l) => l.trim()).filter(Boolean),
                  illustration,
                  cover_image: cover || null,
                  is_published: published,
                }),
              () => setOpen(false),
            );
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="m-title">Titre</Label><Input id="m-title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label htmlFor="m-desc">Description</Label><Textarea id="m-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></div>
          <div className="space-y-1.5"><Label htmlFor="m-obj">Objectifs (un par ligne)</Label><Textarea id="m-obj" value={objectives} onChange={(e) => setObjectives(e.target.value)} rows={5} /></div>
          <div className="space-y-1.5">
            <Label htmlFor="m-ill">Illustration</Label>
            <select id="m-ill" value={illustration} onChange={(e) => setIllustration(e.target.value)} className="h-10 w-full rounded-lg border bg-card px-3">
              {ILLUSTRATION_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-cover">Photo de couverture</Label>
            <select id="m-cover" value={cover} onChange={(e) => setCover(e.target.value)} className="h-10 w-full rounded-lg border bg-card px-3">
              <option value="">Aucune</option>
              {PHOTO_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2"><Switch checked={published} onCheckedChange={setPublished} /> Publié</label>
          <Button type="submit" disabled={pending} className="w-full">Enregistrer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ChapterDialog({ moduleId, chapter }: { moduleId: string; chapter?: ChapterOutline }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useRun();
  const [title, setTitle] = useState(chapter?.title ?? "");
  const [description, setDescription] = useState(chapter?.description ?? "");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {chapter ? (
          <Button variant="ghost" size="icon" aria-label={`Modifier ${chapter.title}`} title="Modifier"><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button variant="outline" size="sm"><Plus aria-hidden className="mr-1 h-4 w-4" /> Chapitre</Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{chapter ? "Modifier le chapitre" : "Nouveau chapitre"}</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () =>
                saveChapter({
                  id: chapter?.id,
                  module_id: moduleId,
                  title,
                  description: description || null,
                  is_published: chapter?.is_published ?? true,
                }),
              () => setOpen(false),
            );
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="c-title">Titre</Label><Input id="c-title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div className="space-y-1.5"><Label htmlFor="c-desc">Description</Label><Textarea id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></div>
          <Button type="submit" disabled={pending} className="w-full">Enregistrer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function NewLessonDialog({ chapterId }: { chapterId: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm"><FilePlus2 aria-hidden className="mr-1 h-4 w-4" /> Leçon</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nouvelle leçon</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const { error, data } = await createLesson(chapterId, title);
              if (error || !data) toast.error(error ?? "La création a échoué.");
              else router.push(`/admin/contenus/lecon/${data.id}`);
            });
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="l-title">Titre</Label><Input id="l-title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <Button type="submit" disabled={pending} className="w-full">Créer et rédiger</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LessonRow({ lesson }: { lesson: LessonSummary }) {
  const router = useRouter();
  const [copying, start] = useTransition();
  const duplicate = () =>
    start(async () => {
      const { error, data } = await duplicateLesson(lesson.id);
      if (error || !data) {
        toast.error(error ?? "La duplication a échoué.");
        return;
      }
      toast.success("Leçon dupliquée, en brouillon.");
      router.push(`/admin/contenus/lecon/${data.id}`);
    });
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg py-0.5 pl-2 hover:bg-accent/50">
      <Link prefetch={false} href={`/admin/contenus/lecon/${lesson.id}`} className="min-w-0 flex-1 truncate hover:underline">{lesson.title}</Link>
      {!lesson.is_published && <Badge variant="secondary">Brouillon</Badge>}
      <Button variant="ghost" size="icon" disabled={copying} aria-label={`Dupliquer ${lesson.title}`} title="Dupliquer" onClick={duplicate}>
        <Copy className="h-4 w-4" />
      </Button>
      <RowActions
        table="lessons"
        id={lesson.id}
        title={lesson.title}
        published={lesson.is_published}
        warning="La leçon, ses exercices et la progression des étudiants sur cette leçon seront supprimés."
        editor={
          <Button asChild variant="ghost" size="icon" aria-label={`Modifier ${lesson.title}`} title="Modifier">
            <Link prefetch={false} href={`/admin/contenus/lecon/${lesson.id}`}><Pencil className="h-4 w-4" /></Link>
          </Button>
        }
      />
    </li>
  );
}

function PublishModule({ module }: { module: ModuleOutline }) {
  const { pending, run } = useRun();
  const everything = module.is_published && module.chapters.every((c) => c.is_published && c.lessons.every((l) => l.is_published));
  return (
    <Button
      variant="outline"
      size="sm"
      className="mb-3"
      disabled={pending}
      onClick={() => run(() => setModulePublished(module.id, !everything), () => toast.success(everything ? "Module entier retiré." : "Module entier publié."))}
    >
      <CheckCheck aria-hidden className="mr-1.5 h-4 w-4" /> {everything ? "Tout retirer" : "Tout publier"}
    </Button>
  );
}

export function ContentTree({ modules, formationId }: { modules: ModuleOutline[]; formationId: string }) {
  return (
    <ul className="space-y-3">
      {modules.map((m, i) => (
        <li key={m.id} className="surface">
          <Collapsible>
            <div className="flex items-center justify-between gap-2 p-3">
              <CollapsibleTrigger className="group flex min-w-0 flex-1 items-center gap-2 text-left font-bold">
                <ChevronRight aria-hidden className="h-4 w-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
                <span className="truncate">{i + 1}. {m.title}</span>
                {!m.is_published && <Badge variant="secondary">Brouillon</Badge>}
              </CollapsibleTrigger>
              <RowActions
                table="modules"
                id={m.id}
                title={m.title}
                published={m.is_published}
                warning="Le module, ses chapitres, leçons, évaluations et les résultats associés seront supprimés."
                editor={<ModuleDialog module={m} formationId={formationId} />}
              />
            </div>
            <CollapsibleContent className="border-t p-3">
              <PublishModule module={m} />
              {m.chapters.map((c) => (
                <section key={c.id} className="mb-3 rounded-xl bg-muted/40 p-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="min-w-0 truncate pl-2 font-sans text-base font-bold">{c.title}</h3>
                    <span className="flex items-center">
                      <NewLessonDialog chapterId={c.id} />
                      <RowActions
                        table="chapters"
                        id={c.id}
                        title={c.title}
                        published={c.is_published}
                        warning="Le chapitre et toutes ses leçons seront supprimés."
                        editor={<ChapterDialog moduleId={m.id} chapter={c} />}
                      />
                    </span>
                  </div>
                  <ul className="mt-1">
                    {c.lessons.map((l) => <LessonRow key={l.id} lesson={l} />)}
                  </ul>
                </section>
              ))}
              <ChapterDialog moduleId={m.id} />
            </CollapsibleContent>
          </Collapsible>
        </li>
      ))}
    </ul>
  );
}
