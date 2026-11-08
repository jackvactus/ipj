import { BookOpen, ClipboardList, FileQuestion, Library, PenLine, Search, Users, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireRole } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { ROLE_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export const metadata: Metadata = { title: "Recherche globale" };

const LIMIT = 15;

type Hit = { key: string; title: string; hint: string; href: string };
type Group = { title: string; icon: LucideIcon; hits: Hit[] };

export default async function GlobalSearchPage(props: { searchParams: Promise<{ q?: string }> }) {
  const searchParams = await props.searchParams;
  await requireRole("admin");
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const term = q.replace(/[%,()*\\]/g, " ");
  let groups: Group[] = [];

  if (term.length >= 2) {
    const supabase = await createClient();
    const pattern = `%${term}%`;
    const [users, lessons, exercises, questions, assessments, resources] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, role").or(`email.ilike.${pattern},full_name.ilike.${pattern}`).limit(LIMIT),
      supabase.from("lessons").select("id, title, summary").or(`title.ilike.${pattern},body.ilike.${pattern}`).limit(LIMIT),
      supabase.from("exercises").select("id, title, lesson_id").or(`title.ilike.${pattern},instructions.ilike.${pattern}`).limit(LIMIT),
      supabase.from("questions").select("id, prompt, assessment_id").ilike("prompt", pattern).limit(LIMIT),
      supabase.from("assessments").select("id, title").ilike("title", pattern).neq("kind", "lesson_check").limit(LIMIT),
      supabase.from("resources").select("id, title, description").ilike("title", pattern).limit(LIMIT),
    ]);

    groups = [
      {
        title: "Comptes", icon: Users,
        hits: rows<{ id: string; full_name: string; email: string; role: Role }>(users).map((u) => ({
          key: u.id, title: u.full_name || u.email, hint: `${ROLE_LABELS[u.role]} · ${u.email}`, href: `/admin/utilisateurs/${u.id}`,
        })),
      },
      {
        title: "Leçons", icon: BookOpen,
        hits: rows<{ id: string; title: string; summary: string | null }>(lessons).map((l) => ({
          key: l.id, title: l.title, hint: l.summary ?? "", href: `/admin/contenus/lecon/${l.id}`,
        })),
      },
      {
        title: "Exercices", icon: PenLine,
        hits: rows<{ id: string; title: string; lesson_id: string }>(exercises).map((e) => ({
          key: e.id, title: e.title, hint: "Exercice", href: `/admin/contenus/lecon/${e.lesson_id}`,
        })),
      },
      {
        title: "Évaluations", icon: ClipboardList,
        hits: rows<{ id: string; title: string }>(assessments).map((a) => ({ key: a.id, title: a.title, hint: "Évaluation", href: `/admin/evaluations/${a.id}` })),
      },
      {
        title: "Questions", icon: FileQuestion,
        hits: rows<{ id: string; prompt: string; assessment_id: string }>(questions).map((x) => ({
          key: x.id, title: x.prompt, hint: "Question", href: `/admin/evaluations/${x.assessment_id}`,
        })),
      },
      {
        title: "Ressources", icon: Library,
        hits: rows<{ id: string; title: string; description: string | null }>(resources).map((r) => ({
          key: r.id, title: r.title, hint: r.description ?? "Ressource", href: "/admin/ressources",
        })),
      },
    ].filter((group) => group.hits.length > 0);
  }

  const total = groups.reduce((sum, g) => sum + g.hits.length, 0);

  return (
    <>
      <PageHeader title="Recherche globale" description="Un compte, une leçon, un exercice, une question ou une ressource." />
      <form className="mb-6 flex gap-2">
        <div className="relative flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Par exemple : arobase, Dupont, clé USB" aria-label="Rechercher" className="pl-9" autoFocus />
        </div>
        <Button type="submit">Rechercher</Button>
      </form>

      {q.length >= 2 && total === 0 && <EmptyState icon={Search} title={`Aucun résultat pour « ${q} »`} />}
      <div className="grid gap-5 lg:grid-cols-2">
        {groups.map((group) => (
          <section key={group.title} className="surface p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold"><group.icon aria-hidden className="h-5 w-5 text-primary" /> {group.title} ({group.hits.length})</h2>
            <ul className="mt-2 divide-y">
              {group.hits.map((hit) => (
                <li key={hit.key}>
                  <Link prefetch={false} href={hit.href} className="block py-2 hover:text-primary">
                    <span className="block truncate font-bold">{hit.title}</span>
                    {hit.hint && <span className="block truncate text-sm text-muted-foreground">{hit.hint}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
