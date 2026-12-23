"use client";

import { ExternalLink, Eye, EyeOff, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Status } from "@/components/erp/ui";
import { Button } from "@/components/ui/button";
import { deleteOnlineCourse, saveOnlineCourse, type OnlineCourseInput } from "@/lib/actions/site";
import { fieldClass } from "@/lib/erp/styles";
import { cn } from "@/lib/utils";

export type AdminOnlineCourse = Omit<OnlineCourseInput, "id"> & { id: string };

const EMPTY: Omit<OnlineCourseInput, "id"> = {
  slug: "", code: "", title: "", url: "https://", summary: "", level: "", audience: "", lessons: 0, modules: 0, topics: [], published: true, sort: 50,
};

const slugify = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/**
 * Catalogue des cours en ligne : ils s'affichent sur la page « Cours en ligne » du site
 * et dans les tableaux de bord de la plateforme (direction, enseignants, étudiants, familles).
 */
export function OnlineCoursesManager({ courses }: { courses: AdminOnlineCourse[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<(Omit<OnlineCourseInput, "id"> & { id?: string }) | null>(null);
  const [topics, setTopics] = useState("");

  const open = (c?: AdminOnlineCourse) => {
    setEditing(c ? { ...c } : { ...EMPTY, sort: (courses.at(-1)?.sort ?? 0) + 10 });
    setTopics((c?.topics ?? []).join("\n"));
  };
  const set = <K extends keyof OnlineCourseInput>(k: K, v: OnlineCourseInput[K]) => setEditing((e) => (e ? { ...e, [k]: v } : e));

  const run = (action: () => Promise<{ ok: boolean; message: string }>, after?: () => void) => start(async () => {
    const res = await action();
    if (res.ok) { toast.success(res.message); after?.(); router.refresh(); } else toast.error(res.message);
  });

  const save = () => {
    if (!editing) return;
    const input: OnlineCourseInput = {
      ...editing,
      slug: editing.slug || slugify(editing.title),
      topics: topics.split("\n").map((t) => t.trim()).filter(Boolean),
    };
    run(() => saveOnlineCourse(input), () => setEditing(null));
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-gradient-to-r from-primary/10 via-highlight/10 to-transparent p-4 shadow-soft">
        <div className="min-w-0">
          <h2 className="font-bold">Cours en ligne</h2>
          <p className="text-sm text-muted-foreground">
            Chaque cours publié apparaît sur la page « Cours en ligne » du site et dans les tableaux de bord de la plateforme.
            Le lien ouvre la plateforme du cours dans un nouvel onglet.
          </p>
        </div>
        <Button size="sm" onClick={() => open()} disabled={pending}><Plus className="h-4 w-4" /> Ajouter un cours</Button>
      </section>

      <ul className="grid gap-4 lg:grid-cols-2">
        {courses.map((c) => (
          <li key={c.id} className={cn("rounded-xl border bg-card p-5 shadow-soft", !c.published && "opacity-70")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">{[c.code, c.level].filter(Boolean).join(" · ") || "Cours"}</p>
                <h3 className="text-lg font-extrabold leading-tight">{c.title}</h3>
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 break-all text-sm text-primary hover:underline">
                  {c.url.replace(/^https:\/\//, "")} <ExternalLink aria-hidden className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
              <Status value={c.published ? "p" : "d"} label={c.published ? "Publié" : "Masqué"} tone={c.published ? "good" : "muted"} />
            </div>
            <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{c.summary}</p>
            <p className="mt-2 text-xs font-semibold text-muted-foreground">{c.lessons} leçons · {c.modules} modules · {c.topics.length} chapitres listés</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={pending} onClick={() => open(c)}><Pencil className="h-4 w-4" /> Modifier</Button>
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => saveOnlineCourse({ ...c, published: !c.published }))}>
                {c.published ? <><EyeOff className="h-4 w-4" /> Masquer</> : <><Eye className="h-4 w-4" /> Publier</>}
              </Button>
              <Button size="sm" variant="ghost" className="ml-auto text-destructive hover:text-destructive" disabled={pending}
                onClick={() => { if (window.confirm(`Retirer « ${c.title} » du catalogue ?`)) run(() => deleteOnlineCourse(c.id)); }}>
                <Trash2 className="h-4 w-4" /> Supprimer
              </Button>
            </div>
          </li>
        ))}
        {courses.length === 0 && (
          <li className="col-span-full rounded-xl border-2 border-dashed p-10 text-center text-sm text-muted-foreground">
            Aucun cours. Ajoutez « Algorithme et structure de données » (https://algorithme-tau.vercel.app/) ou « Initiation à l’informatique » (https://ic3-ivory.vercel.app/).
          </li>
        )}
      </ul>

      {editing && (
        <div role="dialog" aria-modal="true" aria-labelledby="course-title" className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6" onClick={() => setEditing(null)}>
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border bg-card shadow-lift sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b p-4">
              <h2 id="course-title" className="font-bold">{editing.id ? "Modifier le cours" : "Nouveau cours en ligne"}</h2>
              <Button size="sm" variant="ghost" onClick={() => setEditing(null)} aria-label="Fermer"><X className="h-4 w-4" /></Button>
            </div>
            <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold sm:col-span-2">Intitulé
                <input value={editing.title} onChange={(e) => set("title", e.target.value)} maxLength={140} className={cn(fieldClass, "mt-1")} placeholder="Algorithme et structure de données" />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">Lien du cours
                <input value={editing.url} onChange={(e) => set("url", e.target.value)} maxLength={300} inputMode="url" className={cn(fieldClass, "mt-1")} placeholder="https://…" />
              </label>
              <label className="block text-sm font-semibold">Code
                <input value={editing.code} onChange={(e) => set("code", e.target.value)} maxLength={20} className={cn(fieldClass, "mt-1")} placeholder="INF1120" />
              </label>
              <label className="block text-sm font-semibold">Niveau
                <input value={editing.level} onChange={(e) => set("level", e.target.value)} maxLength={80} className={cn(fieldClass, "mt-1")} placeholder="Licence 1" />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">Public visé
                <input value={editing.audience} onChange={(e) => set("audience", e.target.value)} maxLength={160} className={cn(fieldClass, "mt-1")} placeholder="Tronc commun des licences professionnelles" />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">Présentation
                <textarea value={editing.summary} onChange={(e) => set("summary", e.target.value)} maxLength={600} rows={3} className={cn(fieldClass, "mt-1 h-auto py-2")} />
              </label>
              <label className="block text-sm font-semibold">Nombre de leçons
                <input type="number" min={0} max={2000} value={editing.lessons} onChange={(e) => set("lessons", Number(e.target.value) || 0)} className={cn(fieldClass, "mt-1")} />
              </label>
              <label className="block text-sm font-semibold">Nombre de modules
                <input type="number" min={0} max={200} value={editing.modules} onChange={(e) => set("modules", Number(e.target.value) || 0)} className={cn(fieldClass, "mt-1")} />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">Chapitres <span className="font-normal text-muted-foreground">(un par ligne, affichés sur le site)</span>
                <textarea value={topics} onChange={(e) => setTopics(e.target.value)} rows={6} className={cn(fieldClass, "mt-1 h-auto py-2")} />
              </label>
              <label className="block text-sm font-semibold">Ordre d’affichage
                <input type="number" min={0} max={9999} value={editing.sort} onChange={(e) => set("sort", Number(e.target.value) || 0)} className={cn(fieldClass, "mt-1")} />
              </label>
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
                <input type="checkbox" checked={editing.published} onChange={(e) => set("published", e.target.checked)} className="h-4 w-4" /> Publié sur le site et les tableaux de bord
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t bg-muted/30 p-4">
              <Button variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
              <Button onClick={save} disabled={pending || editing.title.trim().length < 3 || !/^https:\/\/\S+$/.test(editing.url)}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Enregistrer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
