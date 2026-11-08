"use client";

import { Pencil, Plus, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { deleteQuestion, saveAssessment, saveQuestion } from "@/lib/actions/content";
import { ILLUSTRATION_KEYS } from "@/lib/content/illustration-keys";
import { DIFFICULTY_LABELS, KIND_LABELS } from "@/lib/format";
import type { Assessment, AssessmentKind, Difficulty, QuestionType } from "@/lib/types";

const SELECT = "h-10 w-full rounded-lg border bg-card px-3";

export type EditableOption = { id?: string; label: string; is_correct: boolean };
export type EditableQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  explanation: string | null;
  illustration: string | null;
  points: number;
  difficulty: Difficulty;
  module_id: string | null;
  lesson_id: string | null;
  options: EditableOption[];
};

export type ModuleChoice = { id: string; title: string };
export type LessonChoice = { id: string; title: string; module_id: string };

const numberOrNull = (value: string) => (value.trim() === "" ? null : Number(value));

/** Convertit une date ISO pour un champ datetime-local, à l'heure de l'utilisateur. */
function toLocalInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

const CREATABLE: AssessmentKind[] = ["quiz", "module_exam", "intermediate", "final_exam"];

export function AssessmentForm({
  assessment, formationId, modules, selectedModules = [],
}: { assessment?: Assessment; formationId: string; modules: ModuleChoice[]; selectedModules?: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState(assessment?.title ?? "");
  const [kind, setKind] = useState<AssessmentKind>(assessment?.kind ?? "quiz");
  const [moduleId, setModuleId] = useState(assessment?.module_id ?? modules[0]?.id ?? "");
  const [description, setDescription] = useState(assessment?.description ?? "");
  const [instructions, setInstructions] = useState(assessment?.instructions ?? "");
  const [duration, setDuration] = useState(assessment?.duration_minutes?.toString() ?? "");
  const [passScore, setPassScore] = useState(assessment?.pass_score ?? 70);
  const [maxAttempts, setMaxAttempts] = useState(assessment?.max_attempts?.toString() ?? "");
  const [questionCount, setQuestionCount] = useState(assessment?.question_count?.toString() ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty | "">(assessment?.difficulty ?? "");
  const [shuffle, setShuffle] = useState(assessment?.shuffle_questions ?? true);
  const [shuffleOptions, setShuffleOptions] = useState(assessment?.shuffle_options ?? true);
  const [corrections, setCorrections] = useState(assessment?.show_corrections ?? true);
  const [opensAt, setOpensAt] = useState(toLocalInput(assessment?.opens_at));
  const [closesAt, setClosesAt] = useState(toLocalInput(assessment?.closes_at));
  const [certificate, setCertificate] = useState(assessment?.grants_certificate ?? false);
  const [requireModules, setRequireModules] = useState(assessment?.requires_module_exams ?? false);
  const [published, setPublished] = useState(assessment?.is_published ?? false);
  const [moduleIds, setModuleIds] = useState<string[]>(selectedModules);

  const transversal = kind === "final_exam" || kind === "intermediate";
  const locked = kind === "lesson_check";

  return (
    <form
      className="surface space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const { error, data } = await saveAssessment({
            id: assessment?.id,
            formation_id: assessment?.formation_id ?? formationId,
            kind,
            module_id: transversal ? null : moduleId,
            lesson_id: assessment?.lesson_id ?? null,
            title,
            description: description || null,
            instructions: instructions || null,
            duration_minutes: numberOrNull(duration),
            pass_score: passScore,
            max_attempts: numberOrNull(maxAttempts),
            question_count: numberOrNull(questionCount),
            difficulty: difficulty || null,
            shuffle_questions: shuffle,
            shuffle_options: shuffleOptions,
            show_corrections: corrections,
            opens_at: fromLocalInput(opensAt),
            closes_at: fromLocalInput(closesAt),
            grants_certificate: certificate,
            requires_module_exams: requireModules,
            is_published: published,
            module_ids: transversal ? moduleIds : [],
          });
          if (error) {
            toast.error(error);
            return;
          }
          toast.success("Évaluation enregistrée.");
          if (!assessment && data) router.push(`/admin/evaluations/${data.id}`);
          else router.refresh();
        });
      }}
    >
      <div className="space-y-1.5"><Label htmlFor="a-title">Titre</Label><Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="a-kind">Type</Label>
          <select id="a-kind" value={kind} disabled={locked} onChange={(e) => setKind(e.target.value as AssessmentKind)} className={SELECT}>
            {(locked ? (["lesson_check"] as AssessmentKind[]) : CREATABLE).map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
          </select>
        </div>
        {!transversal && (
          <div className="space-y-1.5">
            <Label htmlFor="a-module">Module</Label>
            <select id="a-module" value={moduleId} disabled={locked} onChange={(e) => setModuleId(e.target.value)} className={SELECT}>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </div>
        )}
      </div>

      {transversal && (
        <fieldset>
          <legend className="text-sm font-medium">Modules concernés (aucun coché : tous)</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {modules.map((m) => (
              <label key={m.id} className="flex items-center gap-2 rounded-lg border p-2 text-sm">
                <Checkbox
                  checked={moduleIds.includes(m.id)}
                  onCheckedChange={(value) => setModuleIds(value ? [...moduleIds, m.id] : moduleIds.filter((id) => id !== m.id))}
                />
                <span className="min-w-0">{m.title}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="space-y-1.5"><Label htmlFor="a-desc">Description</Label><Textarea id="a-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} /></div>
      <div className="space-y-1.5"><Label htmlFor="a-ins">Consignes affichées à l&apos;étudiant</Label><Textarea id="a-ins" value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={3} /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5"><Label htmlFor="a-dur">Durée en minutes (vide : libre)</Label><Input id="a-dur" type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="a-pass">Note requise (%)</Label><Input id="a-pass" type="number" min={0} max={100} value={passScore} onChange={(e) => setPassScore(Number(e.target.value))} required /></div>
        <div className="space-y-1.5"><Label htmlFor="a-max">Tentatives (vide : illimité)</Label><Input id="a-max" type="number" min={1} max={100} value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="a-count">Questions tirées (vide : toutes)</Label><Input id="a-count" type="number" min={1} max={500} value={questionCount} onChange={(e) => setQuestionCount(e.target.value)} /></div>
        <div className="space-y-1.5">
          <Label htmlFor="a-level">Niveau des questions</Label>
          <select id="a-level" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | "")} className={SELECT}>
            <option value="">Tous</option>
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((k) => <option key={k} value={k}>{DIFFICULTY_LABELS[k]}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="a-open">Ouverture (vide : immédiate)</Label><Input id="a-open" type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="a-close">Fermeture (vide : aucune)</Label><Input id="a-close" type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} /></div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <label className="flex items-center gap-2"><Switch checked={shuffle} onCheckedChange={setShuffle} /> Mélanger les questions</label>
        <label className="flex items-center gap-2"><Switch checked={shuffleOptions} onCheckedChange={setShuffleOptions} /> Mélanger les propositions</label>
        <label className="flex items-center gap-2"><Switch checked={corrections} onCheckedChange={setCorrections} /> Afficher les corrections</label>
        <label className="flex items-center gap-2"><Switch checked={certificate} onCheckedChange={setCertificate} /> Donne droit à l&apos;attestation</label>
        {certificate && <label className="flex items-center gap-2"><Switch checked={requireModules} onCheckedChange={setRequireModules} /> Exiger toutes les évaluations de module</label>}
        <label className="flex items-center gap-2"><Switch checked={published} onCheckedChange={setPublished} /> Publiée</label>
      </div>
      <Button type="submit" disabled={pending}><Save aria-hidden className="mr-2 h-4 w-4" /> Enregistrer</Button>
    </form>
  );
}

function QuestionDialog({
  assessmentId, question, modules, lessons, defaultModule,
}: { assessmentId: string; question?: EditableQuestion; modules: ModuleChoice[]; lessons: LessonChoice[]; defaultModule: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [type, setType] = useState<QuestionType>(question?.type ?? "single");
  const [prompt, setPrompt] = useState(question?.prompt ?? "");
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [illustration, setIllustration] = useState(question?.illustration ?? "");
  const [points, setPoints] = useState(question?.points ?? 1);
  const [difficulty, setDifficulty] = useState<Difficulty>(question?.difficulty ?? "facile");
  const [moduleId, setModuleId] = useState(question?.module_id ?? defaultModule ?? "");
  const [lessonId, setLessonId] = useState(question?.lesson_id ?? "");
  const [options, setOptions] = useState<EditableOption[]>(
    question?.options ?? [{ label: "", is_correct: true }, { label: "", is_correct: false }],
  );

  const moduleLessons = moduleId ? lessons.filter((l) => l.module_id === moduleId) : lessons;

  const changeType = (next: QuestionType) => {
    setType(next);
    if (next === "true_false") {
      const correctIsTrue = options[0]?.is_correct ?? true;
      setOptions([
        { id: options[0]?.id, label: "Vrai", is_correct: correctIsTrue },
        { id: options[1]?.id, label: "Faux", is_correct: !correctIsTrue },
      ]);
    }
  };

  const toggleCorrect = (index: number, value: boolean) =>
    setOptions(
      options.map((o, i) =>
        type === "multiple" ? (i === index ? { ...o, is_correct: value } : o) : { ...o, is_correct: i === index },
      ),
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {question ? (
          <Button variant="ghost" size="icon" aria-label="Modifier la question"><Pencil className="h-4 w-4" /></Button>
        ) : (
          <Button><Plus aria-hidden className="mr-2 h-4 w-4" /> Ajouter une question</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{question ? "Modifier la question" : "Nouvelle question"}</DialogTitle></DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const { error } = await saveQuestion({
                id: question?.id,
                assessment_id: assessmentId,
                type,
                prompt,
                explanation: explanation || null,
                illustration: illustration || null,
                points,
                difficulty,
                module_id: moduleId || null,
                lesson_id: lessonId || null,
                options,
              });
              if (error) {
                toast.error(error);
                return;
              }
              toast.success("Question enregistrée.");
              setOpen(false);
              router.refresh();
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="q-type">Type</Label>
              <select id="q-type" value={type} onChange={(e) => changeType(e.target.value as QuestionType)} className={SELECT}>
                <option value="single">Choix unique</option>
                <option value="multiple">Choix multiple</option>
                <option value="true_false">Vrai ou faux</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="q-level">Difficulté</Label>
              <select id="q-level" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className={SELECT}>
                {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((k) => <option key={k} value={k}>{DIFFICULTY_LABELS[k]}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><Label htmlFor="q-points">Points</Label><Input id="q-points" type="number" min={0.25} max={100} step={0.25} value={points} onChange={(e) => setPoints(Number(e.target.value))} required /></div>
            <div className="space-y-1.5">
              <Label htmlFor="q-ill">Illustration</Label>
              <select id="q-ill" value={illustration} onChange={(e) => setIllustration(e.target.value)} className={SELECT}>
                <option value="">Aucune</option>
                {ILLUSTRATION_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="q-module">Module</Label>
              <select
                id="q-module"
                value={moduleId}
                onChange={(e) => {
                  setModuleId(e.target.value);
                  setLessonId("");
                }}
                className={SELECT}
              >
                <option value="">Aucun</option>
                {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="q-lesson">Leçon à revoir en cas d&apos;erreur</Label>
              <select id="q-lesson" value={lessonId} onChange={(e) => setLessonId(e.target.value)} className={SELECT}>
                <option value="">Aucune</option>
                {moduleLessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="q-prompt">Énoncé</Label><Textarea id="q-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2} required /></div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Propositions (cochez les bonnes réponses)</legend>
            {options.map((o, i) => (
              <div key={o.id ?? i} className="flex items-center gap-2">
                <Checkbox checked={o.is_correct} onCheckedChange={(v) => toggleCorrect(i, v === true)} aria-label={`Proposition ${i + 1} correcte`} />
                <Input
                  value={o.label}
                  aria-label={`Proposition ${i + 1}`}
                  disabled={type === "true_false"}
                  onChange={(e) => setOptions(options.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  required
                />
                {type !== "true_false" && options.length > 2 && (
                  <Button type="button" variant="ghost" size="icon" aria-label={`Retirer la proposition ${i + 1}`} onClick={() => setOptions(options.filter((_, j) => j !== i))}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            {type !== "true_false" && options.length < 10 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setOptions([...options, { label: "", is_correct: false }])}>
                <Plus aria-hidden className="mr-1 h-4 w-4" /> Proposition
              </Button>
            )}
          </fieldset>

          <div className="space-y-1.5"><Label htmlFor="q-exp">Explication affichée dans la correction</Label><Textarea id="q-exp" value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2} /></div>
          <Button type="submit" disabled={pending} className="w-full">Enregistrer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const TYPE_LABELS: Record<QuestionType, string> = {
  single: "Choix unique",
  multiple: "Choix multiple",
  true_false: "Vrai ou faux",
};

export function QuestionManager({
  assessmentId, questions, modules, lessons, defaultModule,
}: { assessmentId: string; questions: EditableQuestion[]; modules: ModuleChoice[]; lessons: LessonChoice[]; defaultModule: string | null }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Questions ({questions.length})</h2>
        <QuestionDialog assessmentId={assessmentId} modules={modules} lessons={lessons} defaultModule={defaultModule} />
      </div>
      <ol className="space-y-2">
        {questions.map((q, i) => (
          <li key={q.id} className="surface flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-bold">{i + 1}. {q.prompt}</p>
              <p className="text-sm text-muted-foreground">
                {TYPE_LABELS[q.type]} · {DIFFICULTY_LABELS[q.difficulty]} · {Number(q.points)} pt · Réponse : {q.options.filter((o) => o.is_correct).map((o) => o.label).join(", ")}
              </p>
            </div>
            <span className="flex shrink-0 items-center">
              <QuestionDialog assessmentId={assessmentId} question={q} modules={modules} lessons={lessons} defaultModule={defaultModule} />
              <ConfirmDelete label={`question ${i + 1}`} warning="La question sera retirée, y compris de l'historique des tentatives." onConfirm={() => deleteQuestion(q.id)} />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
