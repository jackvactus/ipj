import { FileQuestion, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader, Pagination } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { DIFFICULTY_LABELS, formatScore } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Difficulty } from "@/lib/types";

export const metadata: Metadata = { title: "Banque de questions" };

const PAGE_SIZE = 40;
const TYPES: Record<string, string> = { single: "Choix unique", multiple: "Choix multiple", true_false: "Vrai ou faux" };

type Row = {
  id: string;
  prompt: string;
  type: string;
  difficulty: Difficulty;
  assessment_id: string;
  assessments: { title: string } | null;
};
type Stats = Record<string, { answers: number; success_rate: number }>;

export default async function QuestionBankPage(props: { searchParams: Promise<{ q?: string; niveau?: string; type?: string; page?: string }> }) {
  const searchParams = await props.searchParams;
  await requirePermission("assessments.manage");
  const supabase = await createClient();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const level = (Object.keys(DIFFICULTY_LABELS) as Difficulty[]).find((d) => d === searchParams.niveau);
  const type = Object.keys(TYPES).find((t) => t === searchParams.type);

  let query = supabase
    .from("questions")
    .select("id, prompt, type, difficulty, assessment_id, assessments (title)", { count: "exact" })
    .order("created_at", { ascending: false });
  if (q) query = query.ilike("prompt", `%${q.replace(/[%,()*\\]/g, " ")}%`);
  if (level) query = query.eq("difficulty", level);
  if (type) query = query.eq("type", type);
  const from = (page - 1) * PAGE_SIZE;

  const [result, statsResult] = await Promise.all([query.range(from, from + PAGE_SIZE - 1), supabase.rpc("question_stats")]);
  const questions = rows<Row>(result);
  const stats = (statsResult.data ?? {}) as Stats;
  const count = result.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const filters = { ...(q && { q }), ...(level && { niveau: level }), ...(type && { type }) };

  return (
    <>
      <PageHeader title="Banque de questions" description={`${count} question${count > 1 ? "s" : ""}, toutes évaluations confondues.`} />
      <form className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Rechercher dans les énoncés" aria-label="Rechercher" className="pl-9" />
        </div>
        <select name="niveau" defaultValue={level ?? ""} aria-label="Filtrer par difficulté" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Toutes les difficultés</option>
          {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((d) => <option key={d} value={d}>{DIFFICULTY_LABELS[d]}</option>)}
        </select>
        <select name="type" defaultValue={type ?? ""} aria-label="Filtrer par type" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Tous les types</option>
          {Object.entries(TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>

      {questions.length === 0 ? (
        <EmptyState icon={FileQuestion} title="Aucune question trouvée" />
      ) : (
        <ul className="surface divide-y">
          {questions.map((question) => {
            const stat = stats[question.id];
            return (
              <li key={question.id}>
                <Link prefetch={false} href={`/admin/evaluations/${question.assessment_id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-accent/40">
                  <span className="min-w-0 flex-1 basis-80">
                    <span className="block font-bold">{question.prompt}</span>
                    <span className="block text-sm text-muted-foreground">{question.assessments?.title}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{TYPES[question.type]}</Badge>
                    <Badge variant="secondary">{DIFFICULTY_LABELS[question.difficulty]}</Badge>
                    <span className="w-28 text-right text-sm font-bold">{stat ? `${formatScore(stat.success_rate)} réussite` : "Pas encore posée"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} pages={pages} href={(p) => `/admin/questions?${new URLSearchParams({ ...filters, page: String(p) })}`} />
    </>
  );
}
