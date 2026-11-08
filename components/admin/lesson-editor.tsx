"use client";

import { ImagePlus, Loader2, Pencil, Plus, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Markdown } from "@/components/course/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { deleteItem, saveExercise, saveLesson } from "@/lib/actions/content";
import { DIFFICULTY_LABELS, EXERCISE_KIND_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Definition, Difficulty, Exercise, ExerciseKind, Lesson } from "@/lib/types";

const SELECT = "h-10 w-full rounded-lg border bg-card px-3";
const MAX_IMAGE = 5 * 1024 * 1024;

function MarkdownField({
  id, label, value, onChange, rows,
}: { id: string; label: string; value: string; onChange: (v: string) => void; rows: number }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Tabs defaultValue="edit">
        <TabsList>
          <TabsTrigger value="edit">Rédiger</TabsTrigger>
          <TabsTrigger value="preview">Aperçu</TabsTrigger>
        </TabsList>
        <TabsContent value="edit">
          <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className="font-mono text-sm" />
        </TabsContent>
        <TabsContent value="preview">
          <div className="min-h-40 rounded-lg border bg-background p-4"><Markdown source={value || "*Rien à afficher.*"} /></div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Dépose une image pour les leçons et renvoie sa balise Markdown. */
function ImageInserter({ lessonId, onInsert }: { lessonId: string; onInsert: (markdown: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Choisissez une image.");
      return;
    }
    if (file.size > MAX_IMAGE) {
      toast.error("L'image dépasse la limite de 5 Mo.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const name = file.name.normalize("NFD").replace(/[^\w.-]+/g, "-").slice(-60);
    const path = `${lessonId}/${crypto.randomUUID()}-${name}`;
    const { error } = await supabase.storage.from("lesson-media").upload(path, file, { contentType: file.type });
    setBusy(false);
    if (error) {
      toast.error("L'image n'a pas pu être envoyée. Ce format est peut-être refusé.");
      return;
    }
    const { data } = supabase.storage.from("lesson-media").getPublicUrl(path);
    onInsert(`\n\n![Légende de l'image](${data.publicUrl})\n`);
    toast.success("Image ajoutée à la fin du contenu : modifiez sa légende.");
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        aria-label="Choisir une image"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <Loader2 aria-hidden className="mr-1.5 h-4 w-4 animate-spin" /> : <ImagePlus aria-hidden className="mr-1.5 h-4 w-4" />}
        Insérer une image
      </Button>
    </>
  );
}

function DefinitionsField({ value, onChange }: { value: Definition[]; onChange: (v: Definition[]) => void }) {
  const update = (index: number, patch: Partial<Definition>) => onChange(value.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Définitions</legend>
      {value.map((d, i) => (
        <div key={i} className="flex items-start gap-2">
          <Input value={d.term} aria-label={`Mot ${i + 1}`} placeholder="Mot" className="w-40 shrink-0 sm:w-52" onChange={(e) => update(i, { term: e.target.value })} required />
          <Textarea value={d.definition} aria-label={`Définition ${i + 1}`} placeholder="Définition" rows={2} onChange={(e) => update(i, { definition: e.target.value })} required />
          <Button type="button" variant="ghost" size="icon" aria-label={`Retirer la définition ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, { term: "", definition: "" }])}>
        <Plus aria-hidden className="mr-1 h-4 w-4" /> Définition
      </Button>
    </fieldset>
  );
}

export function LessonEditor({ lesson }: { lesson: Lesson }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState(lesson.title);
  const [summary, setSummary] = useState(lesson.summary ?? "");
  const [objectives, setObjectives] = useState(lesson.objectives.join("\n"));
  const [body, setBody] = useState(lesson.body);
  const [recap, setRecap] = useState(lesson.recap ?? "");
  const [definitions, setDefinitions] = useState<Definition[]>(lesson.definitions ?? []);
  const [examples, setExamples] = useState(lesson.examples ?? "");
  const [pitfalls, setPitfalls] = useState(lesson.pitfalls ?? "");
  const [sourcePages, setSourcePages] = useState(lesson.source_pages ?? "");
  const [duration, setDuration] = useState(lesson.duration_minutes);
  const [published, setPublished] = useState(lesson.is_published);

  const save = () =>
    start(async () => {
      const { error } = await saveLesson({
        id: lesson.id,
        title,
        summary: summary || null,
        objectives: objectives.split("\n").map((l) => l.trim()).filter(Boolean),
        body,
        recap: recap || null,
        definitions,
        examples: examples || null,
        pitfalls: pitfalls || null,
        source_pages: sourcePages || null,
        duration_minutes: duration,
        is_published: published,
      });
      if (error) toast.error(error);
      else toast.success("Leçon enregistrée.");
      router.refresh();
    });

  return (
    <form
      className="surface space-y-5 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="space-y-1.5"><Label htmlFor="title">Titre</Label><Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
      <div className="space-y-1.5"><Label htmlFor="summary">Résumé d&apos;introduction</Label><Textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} /></div>
      <div className="space-y-1.5"><Label htmlFor="objectives">Objectifs (un par ligne)</Label><Textarea id="objectives" value={objectives} onChange={(e) => setObjectives(e.target.value)} rows={3} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="duration">Durée (minutes)</Label><Input id="duration" type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(Number(e.target.value))} required /></div>
        <div className="space-y-1.5"><Label htmlFor="pages">Pages du support PDF</Label><Input id="pages" value={sourcePages} onChange={(e) => setSourcePages(e.target.value)} placeholder="Par exemple : 12-14" /></div>
      </div>
      <MarkdownField id="body" label="Contenu de la leçon (Markdown)" value={body} onChange={setBody} rows={22} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="min-w-0 flex-1 basis-80 text-sm text-muted-foreground">
          Mise en forme : <code>## Titre</code>, <code>**gras**</code>, <code>[[Touche]]</code>, <code>![Légende](illus:tant-que)</code>, <code>![Légende](photo:salle-serveurs)</code>, <code>![Titre](widget:sql)</code>, blocs <code>```c</code>, <code>```algo</code>, <code>```sql</code> (exécutable) et <code>```console</code>.
          Encadrés : <code>:::attention</code>, <code>:::info</code>, <code>:::astuce</code>, <code>:::miseajour</code>, <code>:::complement</code>, fermés par <code>:::</code>.
        </p>
        <ImageInserter lessonId={lesson.id} onInsert={(markdown) => setBody((current) => current + markdown)} />
      </div>
      <DefinitionsField value={definitions} onChange={setDefinitions} />
      <MarkdownField id="examples" label="Exemple concret (Markdown)" value={examples} onChange={setExamples} rows={5} />
      <MarkdownField id="pitfalls" label="Erreurs courantes (Markdown)" value={pitfalls} onChange={setPitfalls} rows={5} />
      <MarkdownField id="recap" label="À retenir (Markdown)" value={recap} onChange={setRecap} rows={6} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2"><Switch checked={published} onCheckedChange={setPublished} /> Leçon publiée</label>
        <Button type="submit" disabled={pending}><Save aria-hidden className="mr-2 h-4 w-4" /> Enregistrer la leçon</Button>
      </div>
    </form>
  );
}

function ExerciseDialog({
  lessonId, exercise, correction,
}: { lessonId: string; exercise?: Exercise; correction?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [title, setTitle] = useState(exercise?.title ?? "");
  const [kind, setKind] = useState<ExerciseKind>(exercise?.kind ?? "manipulation");
  const [difficulty, setDifficulty] = useState<Difficulty>(exercise?.difficulty ?? "facile");
  const [objective, setObjective] = useState(exercise?.objective ?? "");
  const [instructions, setInstructions] = useState(exercise?.instructions ?? "");
  const [answer, setAnswer] = useState(correction ?? "");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {exercise ? (
          <Button variant="ghost" size="icon" aria-label={`Modifier ${exercise.title}`}><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button variant="outline"><Plus aria-hidden className="mr-2 h-4 w-4" /> Ajouter un exercice</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{exercise ? "Modifier l'exercice" : "Nouvel exercice"}</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const { error } = await saveExercise({
                id: exercise?.id,
                lesson_id: lessonId,
                kind,
                difficulty,
                objective: objective || null,
                title,
                instructions,
                correction: answer,
              });
              if (error) {
                toast.error(error);
                return;
              }
              toast.success("Exercice enregistré.");
              setOpen(false);
              router.refresh();
            });
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="e-title">Titre</Label><Input id="e-title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="e-kind">Type</Label>
              <select id="e-kind" value={kind} onChange={(e) => setKind(e.target.value as ExerciseKind)} className={SELECT}>
                {(Object.keys(EXERCISE_KIND_LABELS) as ExerciseKind[]).map((k) => <option key={k} value={k}>{EXERCISE_KIND_LABELS[k]}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="e-level">Niveau</Label>
              <select id="e-level" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className={SELECT}>
                {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((k) => <option key={k} value={k}>{DIFFICULTY_LABELS[k]}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="e-obj">Objectif</Label><Input id="e-obj" value={objective} onChange={(e) => setObjective(e.target.value)} maxLength={300} /></div>
          <div className="space-y-1.5"><Label htmlFor="e-ins">Consignes (Markdown)</Label><Textarea id="e-ins" value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={7} required /></div>
          <div className="space-y-1.5"><Label htmlFor="e-cor">Correction (Markdown)</Label><Textarea id="e-cor" value={answer} onChange={(e) => setAnswer(e.target.value)} rows={7} required /></div>
          <Button type="submit" disabled={pending} className="w-full">Enregistrer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ExerciseManager({
  lessonId, exercises, corrections,
}: { lessonId: string; exercises: Exercise[]; corrections: Record<string, string> }) {
  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Exercices</h2>
        <ExerciseDialog lessonId={lessonId} />
      </div>
      <ul className="mt-3 divide-y">
        {exercises.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="block truncate font-bold">{e.title}</span>
              <span className="block text-sm text-muted-foreground">{EXERCISE_KIND_LABELS[e.kind]} · {DIFFICULTY_LABELS[e.difficulty]}</span>
            </span>
            <span className="flex shrink-0 items-center">
              <ExerciseDialog lessonId={lessonId} exercise={e} correction={corrections[e.id]} />
              <ConfirmDelete label={e.title} warning="L'exercice et sa correction seront supprimés." onConfirm={() => deleteItem("exercises", e.id)} />
            </span>
          </li>
        ))}
        {exercises.length === 0 && <li className="py-3 text-muted-foreground">Aucun exercice pour cette leçon.</li>}
      </ul>
    </section>
  );
}
