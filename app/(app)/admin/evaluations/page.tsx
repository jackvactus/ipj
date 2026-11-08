import { BarChart3, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Pagination } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requirePermission } from "@/lib/auth";
import { rows } from "@/lib/errors";
import { KIND_LABELS } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Assessment, AssessmentKind } from "@/lib/types";

export const metadata: Metadata = { title: "Gestion des évaluations" };

const PAGE_SIZE = 30;

export default async function AssessmentsAdminPage(props: { searchParams: Promise<{ q?: string; type?: string; page?: string }> }) {
  const searchParams = await props.searchParams;
  await requirePermission("assessments.manage");
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const type = (Object.keys(KIND_LABELS) as AssessmentKind[]).find((k) => k === searchParams.type);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;

  let query = (await createClient()).from("assessments").select("*, questions (count)", { count: "exact" }).order("position");
  // Les séries de compréhension sont nombreuses : on ne les montre que sur demande.
  query = type ? query.eq("kind", type) : query.neq("kind", "lesson_check");
  if (q) query = query.ilike("title", `%${q.replace(/[%,()*\\]/g, " ")}%`);
  const result = await query.range(from, from + PAGE_SIZE - 1);
  const assessments = rows<Assessment & { questions: { count: number }[] }>(result);
  const count = result.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const pageLink = (p: number) => `/admin/evaluations?${new URLSearchParams({ ...(q && { q }), ...(type && { type }), page: String(p) })}`;

  return (
    <>
      <PageHeader
        title="Gestion des évaluations"
        description={`${count} évaluation${count > 1 ? "s" : ""}`}
        actions={<Button asChild><Link prefetch={false} href="/admin/evaluations/nouvelle"><Plus aria-hidden className="mr-2 h-4 w-4" /> Nouvelle évaluation</Link></Button>}
      />

      <form className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Rechercher par titre" aria-label="Rechercher" className="pl-9" />
        </div>
        <select name="type" defaultValue={type ?? ""} aria-label="Filtrer par type" className="h-10 rounded-lg border bg-card px-3">
          <option value="">QCM et évaluations</option>
          {(Object.keys(KIND_LABELS) as AssessmentKind[]).map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
        </select>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>

      <div className="surface overflow-x-auto">
        <Table className="min-w-[48rem]">
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Questions</TableHead>
              <TableHead>Durée</TableHead>
              <TableHead>Tentatives</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead><span className="sr-only">Résultats</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assessments.map((a) => (
              <TableRow key={a.id}>
                <TableCell><Link prefetch={false} href={`/admin/evaluations/${a.id}`} className="font-bold hover:underline">{a.title}</Link></TableCell>
                <TableCell>{KIND_LABELS[a.kind]}</TableCell>
                <TableCell>{a.questions[0]?.count ?? 0}</TableCell>
                <TableCell>{a.duration_minutes ? `${a.duration_minutes} min` : "Libre"}</TableCell>
                <TableCell>{a.max_attempts ?? "Illimitées"}</TableCell>
                <TableCell>{a.is_published ? <Badge className="bg-success text-success-foreground hover:bg-success">Publiée</Badge> : <Badge variant="secondary">Brouillon</Badge>}</TableCell>
                <TableCell>
                  {a.kind !== "lesson_check" && (
                    <Button asChild variant="ghost" size="icon" aria-label={`Résultats de ${a.title}`} title="Résultats">
                      <Link prefetch={false} href={`/enseignant/resultats?evaluation=${a.id}`}><BarChart3 className="h-4 w-4" /></Link>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {assessments.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Aucune évaluation trouvée.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination page={page} pages={pages} href={pageLink} />
    </>
  );
}
