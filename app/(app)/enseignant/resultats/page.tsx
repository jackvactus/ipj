import { ClipboardList, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader, Pagination } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { getOutline } from "@/lib/course";
import { unwrap } from "@/lib/errors";
import { formatDateTime, formatScore, KIND_LABELS } from "@/lib/format";
import { filtersToQuery, parseResultFilters, queryResults } from "@/lib/results";
import { createClient } from "@/lib/supabase/server";
import type { StudentOverview } from "@/lib/types";

export const metadata: Metadata = { title: "Résultats des étudiants" };

const PAGE_SIZE = 25;
const SELECT = "h-10 w-full rounded-lg border bg-card px-3";

export default async function StaffResultsPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  const searchParams = await props.searchParams;
  await requireRole("teacher", "admin");
  const filters = parseResultFilters((name) => searchParams[name]);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  const [{ results, count }, overviewResult, outline] = await Promise.all([
    queryResults(filters, { from, to: from + PAGE_SIZE - 1 }),
    supabase.rpc("student_overview"),
    getOutline(),
  ]);
  const { students } = unwrap(overviewResult) as StudentOverview;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const query = filtersToQuery(filters);
  const pageLink = (p: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(p));
    return `/enseignant/resultats?${params}`;
  };

  return (
    <>
      <PageHeader
        title="Résultats des étudiants"
        description={`${count} résultat${count > 1 ? "s" : ""}, hors questions de compréhension.`}
        actions={
          <Button asChild variant="outline">
            <a href={`/api/enseignant/export?${query}`}><Download aria-hidden className="mr-2 h-4 w-4" /> Exporter en CSV</a>
          </Button>
        }
      />

      <form className="surface mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.4fr_1fr_1fr_1fr_auto]">
        {filters.evaluation && <input type="hidden" name="evaluation" value={filters.evaluation} />}
        <div className="space-y-1">
          <Label htmlFor="f-student">Étudiant</Label>
          <select id="f-student" name="etudiant" defaultValue={filters.student ?? ""} className={SELECT}>
            <option value="">Tous</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="f-module">Module</Label>
          <select id="f-module" name="module" defaultValue={filters.module ?? ""} className={SELECT}>
            <option value="">Tous</option>
            {outline?.modules.map((m, i) => <option key={m.id} value={m.id}>{i + 1}. {m.title}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="f-from">Du</Label>
          <Input id="f-from" name="du" type="date" defaultValue={filters.from} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="f-to">Au</Label>
          <Input id="f-to" name="au" type="date" defaultValue={filters.to} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="f-status">Statut</Label>
          <select id="f-status" name="statut" defaultValue={filters.status ?? ""} className={SELECT}>
            <option value="">Tous</option>
            <option value="reussi">Réussi</option>
            <option value="echec">Non validé</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" variant="secondary">Filtrer</Button>
          <Button asChild variant="ghost"><Link href="/enseignant/resultats">Effacer</Link></Button>
        </div>
      </form>

      {results.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Aucun résultat">Modifiez les filtres, ou revenez lorsque des évaluations auront été passées.</EmptyState>
      ) : (
        <div className="surface overflow-x-auto">
          <Table className="min-w-[52rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Étudiant</TableHead>
                <TableHead>Évaluation</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Link href={`/enseignant/etudiants/${r.user_id}`} className="font-bold hover:underline">{r.profiles?.full_name || r.profiles?.email}</Link>
                  </TableCell>
                  <TableCell>
                    <Link href={`/evaluation/resultat/${r.id}`} className="hover:underline">{r.assessments?.title}</Link>
                    <span className="block text-sm text-muted-foreground">{r.assessments ? KIND_LABELS[r.assessments.kind] : ""}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDateTime(r.submitted_at)}</TableCell>
                  <TableCell className="font-bold">{formatScore(r.score)}</TableCell>
                  <TableCell>
                    {r.passed ? <Badge className="bg-success text-success-foreground hover:bg-success">Réussi</Badge> : <Badge variant="secondary">Non validé</Badge>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Pagination page={page} pages={pages} href={pageLink} />
    </>
  );
}
